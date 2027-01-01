import crypto from "node:crypto";
import "server-only";
import { findOwnerEmail } from "@/lib/accounts";
import { scoped } from "@/lib/account-scope";
import { codedError } from "@/lib/account-state";
import { sendAlert } from "@/lib/alerts";
import { enterFormSubmitter, enterNewSubscriber } from "@/lib/automations";
import { cleanFirstName, cleanTags } from "@/lib/contact-fields";
import { upsertContact } from "@/lib/contacts";
import { toCsvCell } from "@/lib/contacts-csv";
import { APP_NAME, isSendingEnabled } from "@/lib/config";
import { connectDb } from "@/lib/db";
import {
	FORM_LIMITS,
	FORM_RATE_LIMITS,
	getFormTemplate,
	getHost,
	isAllowedHost,
	normalizeDomains,
	normalizeFormFields,
	validateFormConfig,
	validateSubmissionPayload,
} from "@/lib/form-rules";
import { canSendPlatformEmail, sendPlatformEmail } from "@/lib/platform-email";
import { isRateLimited } from "@/lib/rate-limit";
import { escapeHtml } from "@/lib/render-email";
import { sendTransactionalFormEmail } from "@/lib/sending";
import { isObjectIdString, normalizeEmail } from "@/lib/validation";
import Contact from "@/models/Contact";
import Domain from "@/models/Domain";
import Form from "@/models/Form";
import FormSubmission from "@/models/FormSubmission";
import Newsletter from "@/models/Newsletter";
import TeamMember from "@/models/TeamMember";

export function generateAccessKey() {
	return `mmf_${crypto.randomBytes(16).toString("hex")}`;
}

export async function listAllowedAlertRecipients(account, newsletterId) {
	const [ownerEmail, teamMembers, verifiedDomains] = await Promise.all([
		findOwnerEmail(account._id),
		TeamMember.find(scoped(account, { newsletterId, joinedAt: { $ne: null } }))
			.select({ email: 1 })
			.lean(),
		Domain.find(scoped(account, { verified: true })).select({ domain: 1 }).lean(),
	]);
	const exact = new Set([ownerEmail, ...teamMembers.map((m) => m.email)].map(normalizeEmail).filter(Boolean));
	const domains = new Set(verifiedDomains.map((d) => String(d.domain ?? "").toLowerCase()).filter(Boolean));
	return { ownerEmail: normalizeEmail(ownerEmail), exact, domains };
}

export async function filterVerifiedAlertRecipients(account, newsletterId, recipients = []) {
	const cleaned = [...new Set((Array.isArray(recipients) ? recipients : []).map(normalizeEmail).filter(Boolean))].slice(
		0,
		FORM_LIMITS.alertRecipients
	);
	if (cleaned.length === 0) return [];
	const { exact, domains } = await listAllowedAlertRecipients(account, newsletterId);
	const allowed = [];
	for (const email of cleaned) {
		const domain = email.split("@")[1] ?? "";
		if (!exact.has(email) && !domains.has(domain)) {
			throw codedError({
				code: "validation_failed",
				message: `Alert recipient ${email} must belong to the account owner, an active team member, or a verified sending domain`,
			});
		}
		allowed.push(email);
	}
	return allowed;
}

export async function createFormRecord(account, newsletter, { template = "contact", name } = {}) {
	await connectDb();
	const count = await Form.countDocuments(scoped(account, { newsletterId: newsletter._id, deletedAt: null }));
	if (count >= FORM_LIMITS.maxFormsPerNewsletter) {
		throw codedError({
			code: "conflict",
			message: `A newsletter can have at most ${FORM_LIMITS.maxFormsPerNewsletter} custom forms`,
		});
	}
	const tpl = getFormTemplate(template);
	const fields = normalizeFormFields(tpl.fields);
	const title = String(name ?? "").trim().slice(0, FORM_LIMITS.name) || tpl.name;
	const ownerEmail = await findOwnerEmail(account._id);
	return Form.create({
		accountId: account._id,
		newsletterId: newsletter._id,
		name: title,
		accessKey: generateAccessKey(),
		enabled: true,
		fields,
		buttonText: tpl.buttonText || "Send message",
		successMessage: tpl.successMessage || "Thanks! Your message has been received.",
		alert: {
			enabled: true,
			subject: `New ${title} submission`,
			...(ownerEmail && { recipients: [normalizeEmail(ownerEmail)].filter(Boolean) }),
		},
		autoReply: tpl.autoReply ?? { enabled: false, subject: "We received your message", body: "Thanks for reaching out! We'll reply shortly." },
		contactSync: tpl.contactSync ?? { enabled: false, tags: [], requireConsent: true },
	});
}

export async function updateFormRecord(account, form, input) {
	const fields = input.fields !== undefined ? normalizeFormFields(input.fields) : form.fields;
	const allowedDomains = input.allowedDomains !== undefined ? normalizeDomains(input.allowedDomains) : form.allowedDomains;
	const nextValues = {
		name: input.name !== undefined ? String(input.name).trim() : form.name,
		enabled: input.enabled !== undefined ? Boolean(input.enabled) : form.enabled,
		fields,
		buttonText:
			input.buttonText !== undefined
				? String(input.buttonText).trim().slice(0, FORM_LIMITS.buttonText) || "Send message"
				: form.buttonText,
		successMessage:
			input.successMessage !== undefined
				? String(input.successMessage).trim().slice(0, FORM_LIMITS.successMessage) || "Thanks! Your message has been received."
				: form.successMessage,
		redirectUrl: input.redirectUrl !== undefined ? String(input.redirectUrl).trim() : form.redirectUrl,
		allowedDomains,
	};
	const problem = validateFormConfig(nextValues);
	if (problem) throw codedError({ code: "validation_failed", message: problem });

	const alert = {
		enabled: input.alert?.enabled !== undefined ? Boolean(input.alert.enabled) : Boolean(form.alert?.enabled),
		subject:
			input.alert?.subject !== undefined
				? String(input.alert.subject).trim().slice(0, FORM_LIMITS.alertSubject)
				: (form.alert?.subject ?? ""),
		recipients:
			input.alert?.recipients !== undefined
				? await filterVerifiedAlertRecipients(account, form.newsletterId, input.alert.recipients)
				: (form.alert?.recipients ?? []),
	};
	const autoReply = {
		enabled: input.autoReply?.enabled !== undefined ? Boolean(input.autoReply.enabled) : Boolean(form.autoReply?.enabled),
		subject:
			input.autoReply?.subject !== undefined
				? String(input.autoReply.subject).trim().slice(0, FORM_LIMITS.autoReplySubject)
				: (form.autoReply?.subject ?? ""),
		body:
			input.autoReply?.body !== undefined
				? String(input.autoReply.body).trim().slice(0, FORM_LIMITS.autoReplyBody)
				: (form.autoReply?.body ?? ""),
	};
	const contactSync = {
		enabled: input.contactSync?.enabled !== undefined ? Boolean(input.contactSync.enabled) : Boolean(form.contactSync?.enabled),
		tags:
			input.contactSync?.tags !== undefined
				? cleanTags(input.contactSync.tags)
				: (form.contactSync?.tags ?? []),
		requireConsent:
			input.contactSync?.requireConsent !== undefined
				? Boolean(input.contactSync.requireConsent)
				: (form.contactSync?.requireConsent ?? true),
	};

	return Form.findOneAndUpdate(
		scoped(account, { _id: form._id, deletedAt: null }),
		{ $set: { ...nextValues, alert, autoReply, contactSync } },
		{ returnDocument: "after" }
	).lean();
}

export async function softDeleteForm(account, formId) {
	if (!isObjectIdString(String(formId ?? ""))) return null;
	return Form.findOneAndUpdate(
		scoped(account, { _id: formId, deletedAt: null }),
		{ $set: { deletedAt: new Date(), enabled: false } },
		{ returnDocument: "after" }
	).lean();
}

export async function listNewsletterForms(account, newsletterId) {
	await connectDb();
	return Form.find(scoped(account, { newsletterId, deletedAt: null }))
		.sort({ createdAt: -1 })
		.lean();
}

export async function listSubmissions(account, formId, { status = null, search = "", before = null, limit = 50 } = {}) {
	await connectDb();
	const query = {
		formId,
		...(status && status !== "all" && { status }),
		...(before && isObjectIdString(before) && { _id: { $lt: before } }),
		...(search?.trim() && {
			$or: [
				{ submitterEmail: { $regex: escapeRegex(search.trim()), $options: "i" } },
				{ submitterName: { $regex: escapeRegex(search.trim()), $options: "i" } },
			],
		}),
	};
	const rows = await FormSubmission.find(scoped(account, query))
		.sort({ _id: -1 })
		.limit(limit + 1)
		.lean();
	const page = rows.slice(0, limit);
	return {
		submissions: page,
		nextCursor: rows.length > limit ? String(page.at(-1)._id) : null,
	};
}

function escapeRegex(value) {
	return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function recountFormStats(account, formId) {
	const [row] = await FormSubmission.aggregate([
		{ $match: scoped(account, { formId: formId }) },
		{
			$group: {
				_id: null,
				total: { $sum: 1 },
				unread: { $sum: { $cond: [{ $eq: ["$status", "new"] }, 1, 0] } },
				spam: { $sum: { $cond: [{ $eq: ["$status", "spam"] }, 1, 0] } },
			},
		},
	]);
	const stats = { total: row?.total ?? 0, unread: row?.unread ?? 0, spam: row?.spam ?? 0 };
	await Form.updateOne(scoped(account, { _id: formId }), { $set: { stats } });
	return stats;
}

export async function setSubmissionStatus(account, formId, submissionId, status) {
	if (!isObjectIdString(String(submissionId ?? ""))) return null;
	const updated = await FormSubmission.findOneAndUpdate(
		scoped(account, { _id: submissionId, formId }),
		{ $set: { status } },
		{ returnDocument: "after" }
	).lean();
	if (updated) await recountFormStats(account, updated.formId);
	return updated;
}

export async function deleteSubmissionRecord(account, formId, submissionId) {
	if (!isObjectIdString(String(submissionId ?? ""))) return false;
	const deleted = await FormSubmission.findOneAndDelete(scoped(account, { _id: submissionId, formId })).lean();
	if (!deleted) return false;
	await recountFormStats(account, deleted.formId);
	return true;
}

export async function buildSubmissionsCsv(account, form) {
	const submissions = await FormSubmission.find(scoped(account, { formId: form._id }))
		.sort({ createdAt: -1 })
		.limit(10_000)
		.lean();
	const extraKeys = new Set();
	for (const sub of submissions) {
		for (const key of Object.keys(sub.data ?? {})) extraKeys.add(key);
	}
	const schemaKeys = (form.fields ?? []).map((f) => f.key);
	const allKeys = [...schemaKeys, ...[...extraKeys].filter((k) => !schemaKeys.includes(k))];
	const header = ["id", "status", "submitter_email", "submitter_name", "source_domain", "submitted_at", ...allKeys]
		.map(toCsvCell)
		.join(",");
	const lines = submissions.map((sub) => {
		const row = [
			String(sub._id),
			sub.status,
			sub.submitterEmail ?? "",
			sub.submitterName ?? "",
			sub.sourceDomain ?? "",
			sub.createdAt,
			...allKeys.map((k) => (sub.data?.[k] === undefined ? "" : sub.data[k])),
		];
		return row.map(toCsvCell).join(",");
	});
	return `${[header, ...lines].join("\r\n")}\r\n`;
}

function renderAlertEmailContent({ form, submission, newsletter }) {
	const labelByKey = new Map((form.fields ?? []).map((f) => [f.key, f.label]));
	const entries = Object.entries(submission.data ?? {});
	const subject = form.alert?.subject?.trim() || `New submission: ${form.name}`;

	const textLines = [
		`New submission on "${form.name}" (${newsletter?.name ?? APP_NAME}):`,
		"",
		...entries.map(([key, value]) => `${labelByKey.get(key) ?? key}: ${value === true ? "Yes" : value === false ? "No" : String(value)}`),
		"",
		submission.sourceDomain ? `Source site: ${submission.sourceDomain}` : null,
	].filter(Boolean);

	const rowsHtml = entries
		.map(([key, value]) => {
			const display = value === true ? "Yes" : value === false ? "No" : String(value);
			return `<tr><td style="padding:8px 12px;border-bottom:1px solid #e4e4e7;color:#71717a;font-size:13px;vertical-align:top;width:32%">${escapeHtml(labelByKey.get(key) ?? key)}</td><td style="padding:8px 12px;border-bottom:1px solid #e4e4e7;color:#18181b;font-size:14px;white-space:pre-wrap">${escapeHtml(display)}</td></tr>`;
		})
		.join("");

	const html = [
		`<div style="max-width:560px;margin:0 auto;padding:24px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#18181b">`,
		`<h2 style="margin:0 0 8px;font-size:18px;font-weight:600">${escapeHtml(subject)}</h2>`,
		`<p style="margin:0 0 18px;font-size:13px;color:#71717a">Submitted via ${escapeHtml(form.name)}${submission.sourceDomain ? ` on ${escapeHtml(submission.sourceDomain)}` : ""}</p>`,
		`<table style="width:100%;border-collapse:collapse;border:1px solid #e4e4e7;border-radius:8px">${rowsHtml}</table>`,
		submission.submitterEmail
			? `<p style="margin:16px 0 0;font-size:12px;color:#71717a">Reply directly to this email to answer ${escapeHtml(submission.submitterEmail)}.</p>`
			: "",
		`</div>`,
	].join("");

	return { subject, text: textLines.join("\n"), html };
}

export function renderSimpleHtmlEmail(bodyText) {
	const safeParagraphs = String(bodyText ?? "")
		.split(/\n{2,}/)
		.map((block) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#18181b;white-space:pre-wrap">${escapeHtml(block.trim())}</p>`)
		.join("");
	return `<div style="max-width:560px;margin:0 auto;padding:24px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif">${safeParagraphs}</div>`;
}

async function dispatchSubmissionEmailsAndSync({ form, newsletter, submission, country }) {
	const updates = {};

	// 1. Optional Contact sync (only if email provided and consent rules satisfied).
	let matchedContact = null;
	if (form.contactSync?.enabled && submission.submitterEmail) {
		const hasConsent = !form.contactSync.requireConsent || Boolean(submission.data?.consent);
		if (hasConsent) {
			try {
				const { contact, created } = await upsertContact({
					newsletter,
					email: submission.submitterEmail,
					source: "form",
					resubscribe: false,
					profile: {
						...(submission.submitterName && { firstName: cleanFirstName(submission.submitterName) }),
						...(form.contactSync.tags?.length && { tags: form.contactSync.tags }),
					},
					country,
				});
				matchedContact = contact;
				updates.syncedContactId = contact._id;
				if (created && contact.status === "active") {
					await enterNewSubscriber({ newsletter, contact }).catch(() => {});
				}
			} catch (error) {
				console.error(`[forms] Contact sync failed for ${submission._id}:`, error.message);
			}
		}
	}

	// 1b. Trigger any matching form_submitted automations for active contacts (synced now or already subscribed).
	if (!matchedContact && submission.submitterEmail) {
		matchedContact = await Contact.findOne(
			scoped(form.accountId, { newsletterId: form.newsletterId, email: submission.submitterEmail, status: "active" })
		)
			.select({ _id: 1, status: 1, newsletterId: 1 })
			.lean();
	}
	if (matchedContact?.status === "active") {
		await enterFormSubmitter({ newsletter, contact: matchedContact, form }).catch(() => {});
	}

	// 2. Owner alert email & in-app dashboard notification.
	if (form.alert?.enabled) {
		try {
			const accountObj = { _id: form.accountId };
			const { ownerEmail } = await listAllowedAlertRecipients(accountObj, form.newsletterId);
			const recipients = [...new Set([...(form.alert.recipients ?? []), ownerEmail].map(normalizeEmail).filter(Boolean))];
			const content = renderAlertEmailContent({ form, submission, newsletter });
			if (recipients.length > 0 && canSendPlatformEmail()) {
				await Promise.all(
					recipients.map((to) =>
						sendPlatformEmail({
							to,
							subject: content.subject,
							text: content.text,
							html: content.html,
							...(submission.submitterEmail && { replyTo: submission.submitterEmail }),
						})
					)
				);
				updates.alertSentAt = new Date();
			} else if (recipients.length > 0 && process.env.NODE_ENV === "development") {
				console.info(`[form-alert] ${form.name} -> ${recipients.join(", ")} | ${submission.submitterEmail ?? "anonymous"}`);
				updates.alertSentAt = new Date();
			}
			await sendAlert({
				accountId: form.accountId,
				key: `form-submission:${form._id}`,
				title: `New submission: ${form.name}`,
				detail: submission.submitterEmail ? `From ${submission.submitterEmail}` : "Anonymous submission received",
				path: `/forms/${form._id}`,
				cooldownMinutes: 1,
			}).catch(() => {});
		} catch (error) {
			updates.alertError = error.message.slice(0, 300);
		}
	}

	// 3. Optional auto-reply confirmation email to the submitter.
	if (form.autoReply?.enabled && submission.submitterEmail && form.autoReply.subject?.trim() && form.autoReply.body?.trim()) {
		if (isSendingEnabled()) {
			try {
				await sendTransactionalFormEmail({
					accountId: form.accountId,
					newsletterId: form.newsletterId,
					to: submission.submitterEmail,
					subject: form.autoReply.subject.trim(),
					text: form.autoReply.body.trim(),
					html: renderSimpleHtmlEmail(form.autoReply.body.trim()),
				});
				updates.autoReplySentAt = new Date();
			} catch (error) {
				updates.autoReplyError = error.message.slice(0, 300);
			}
		} else {
			updates.autoReplyError = "Sending is turned off";
		}
	}

	if (Object.keys(updates).length > 0) {
		await FormSubmission.updateOne(scoped({ _id: form.accountId }, { _id: submission._id }), { $set: updates });
	}
}

export async function processFormSubmission({ accessKey, rawBody, ip, originHeader, refererHeader, country = null }) {
	// Honeypot check: bots filling hidden fields get a silent success response.
	if (String(rawBody?.website ?? "").trim() || String(rawBody?.botcheck ?? "").trim()) {
		return { ok: true, honeypot: true, message: "Thanks! Your message has been received." };
	}

	if (await isRateLimited({ ...FORM_RATE_LIMITS.perIp, key: ip })) {
		return { status: 429, error: "Too many submissions from your network. Try again in a few minutes." };
	}

	await connectDb();
	const form = await Form.findOne({ accessKey: String(accessKey ?? ""), deletedAt: null })
		.setOptions({ crossAccount: true })
		.lean();
	if (!form || !form.enabled) return { status: 404, error: "This form is unavailable" };

	if (await isRateLimited({ ...FORM_RATE_LIMITS.perForm, key: String(form._id) })) {
		return { status: 429, error: "This form is busy. Try again in a few minutes." };
	}

	const host = getHost(originHeader) ?? getHost(refererHeader);
	if (form.allowedDomains?.length && !isAllowedHost(host, form.allowedDomains)) {
		return { status: 403, error: "This form does not accept submissions from this domain" };
	}

	const parsed = validateSubmissionPayload(form, rawBody);
	if (parsed.error) return { status: 400, error: parsed.error };

	const newsletter = await Newsletter.findOne(scoped({ _id: form.accountId }, { _id: form.newsletterId })).lean();
	if (!newsletter) return { status: 404, error: "This form is unavailable" };

	const submission = await FormSubmission.create({
		accountId: form.accountId,
		formId: form._id,
		newsletterId: form.newsletterId,
		data: parsed.data,
		...(parsed.submitterEmail && { submitterEmail: parsed.submitterEmail }),
		...(parsed.submitterName && { submitterName: parsed.submitterName }),
		sourceDomain: host ?? undefined,
		country: country ?? undefined,
		status: "new",
	});

	await Form.updateOne(scoped({ _id: form.accountId }, { _id: form._id }), {
		$inc: { "stats.total": 1, "stats.unread": 1 },
		$set: { lastSubmittedAt: submission.createdAt },
	});

	return {
		ok: true,
		status: 201,
		form,
		submission,
		newsletter,
		message: form.successMessage || "Thanks! Your message has been received.",
		redirectUrl: form.redirectUrl || null,
		runPostSubmit: () => dispatchSubmissionEmailsAndSync({ form, newsletter, submission, country }),
	};
}

export async function replyToSubmission({ account, user, formId, submissionId, subject, body }) {
	await connectDb();
	const form = await Form.findOne(scoped(account, { _id: formId, deletedAt: null })).lean();
	if (!form) throw codedError({ code: "not_found", message: "Form not found" });
	const submission = await FormSubmission.findOne(scoped(account, { _id: submissionId, formId: form._id })).lean();
	if (!submission) throw codedError({ code: "not_found", message: "Submission not found" });
	if (!submission.submitterEmail) {
		throw codedError({ code: "validation_failed", message: "This submission has no email address to reply to" });
	}
	const cleanSubject = String(subject ?? "").trim();
	const cleanBody = String(body ?? "").trim();
	if (!cleanSubject) throw codedError({ code: "validation_failed", message: "Enter an email subject" });
	if (!cleanBody) throw codedError({ code: "validation_failed", message: "Enter a reply message" });

	const sent = await sendTransactionalFormEmail({
		accountId: account._id,
		newsletterId: form.newsletterId,
		to: submission.submitterEmail,
		subject: cleanSubject,
		text: cleanBody,
		html: renderSimpleHtmlEmail(cleanBody),
	});

	const updated = await FormSubmission.findOneAndUpdate(
		scoped(account, { _id: submission._id }),
		{
			$set: {
				status: "read",
				lastReply: { subject: cleanSubject, sentAt: sent.sentAt, sentBy: user?.email ?? "API" },
			},
		},
		{ returnDocument: "after" }
	).lean();
	await recountFormStats(account, form._id);
	return updated;
}
