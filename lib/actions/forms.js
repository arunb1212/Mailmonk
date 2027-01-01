import "server-only";
import * as z from "zod";
import { scopedNewsletter } from "@/lib/account-scope";
import { defineAction } from "@/lib/actions/define-action";
import { actionError } from "@/lib/actions/errors";
import { dateOutput, findNewsletter, idInput, newsletterFilterInput, newsletterInput, tagInput, toIso } from "@/lib/actions/shared";
import { FORM_FIELD_TYPES, FORM_LIMITS, FORM_TEMPLATES, SUBMISSION_STATUSES } from "@/lib/form-rules";
import {
	createFormRecord,
	deleteSubmissionRecord,
	listNewsletterForms,
	listSubmissions,
	replyToSubmission,
	setSubmissionStatus,
	softDeleteForm,
	updateFormRecord,
} from "@/lib/forms";
import { isObjectIdString } from "@/lib/validation";
import Form from "@/models/Form";

const GROUP = "Forms";

const FormFieldSchema = z.object({
	key: z.string().trim().min(1).max(FORM_LIMITS.maxFieldKey).describe("Machine-friendly field key (lowercase letters, digits, underscores)"),
	label: z.string().trim().min(1).max(FORM_LIMITS.maxFieldLabel).describe("Field label shown on hosted forms and alerts"),
	type: z.enum(FORM_FIELD_TYPES).describe("Field type: text, email, tel, textarea, select, or checkbox"),
	placeholder: z.string().max(FORM_LIMITS.maxPlaceholder).optional().describe("Placeholder hint text"),
	required: z.boolean().optional().describe("Whether the field is required"),
	options: z.array(z.string().max(FORM_LIMITS.maxOptionLength)).max(FORM_LIMITS.maxOptions).optional().describe("Choices for select dropdowns"),
});

const FormSchema = z.object({
	id: z.string(),
	newsletterId: z.string(),
	name: z.string(),
	accessKey: z.string(),
	enabled: z.boolean(),
	fields: z.array(FormFieldSchema),
	buttonText: z.string(),
	successMessage: z.string(),
	redirectUrl: z.string(),
	allowedDomains: z.array(z.string()),
	alert: z.object({
		enabled: z.boolean(),
		subject: z.string(),
		recipients: z.array(z.string()),
	}),
	autoReply: z.object({
		enabled: z.boolean(),
		subject: z.string(),
		body: z.string(),
	}),
	contactSync: z.object({
		enabled: z.boolean(),
		tags: z.array(z.string()),
		requireConsent: z.boolean(),
	}),
	stats: z.object({ total: z.number(), unread: z.number(), spam: z.number() }),
	lastSubmittedAt: dateOutput,
	createdAt: dateOutput,
});

const SubmissionSchema = z.object({
	id: z.string(),
	formId: z.string(),
	newsletterId: z.string(),
	status: z.enum(SUBMISSION_STATUSES),
	submitterEmail: z.string().nullable(),
	submitterName: z.string().nullable(),
	sourceDomain: z.string().nullable(),
	data: z.record(z.string(), z.union([z.string(), z.boolean()])),
	alertSentAt: dateOutput,
	autoReplySentAt: dateOutput,
	lastReply: z
		.object({ subject: z.string(), sentAt: dateOutput, sentBy: z.string() })
		.nullable(),
	createdAt: dateOutput,
});

function toForm(doc) {
	return {
		id: String(doc._id),
		newsletterId: String(doc.newsletterId),
		name: doc.name,
		accessKey: doc.accessKey,
		enabled: Boolean(doc.enabled),
		fields: (doc.fields ?? []).map((f) => ({
			key: f.key,
			label: f.label,
			type: f.type,
			placeholder: f.placeholder ?? "",
			required: Boolean(f.required),
			...(f.options?.length && { options: f.options }),
		})),
		buttonText: doc.buttonText ?? "Send message",
		successMessage: doc.successMessage ?? "",
		redirectUrl: doc.redirectUrl ?? "",
		allowedDomains: doc.allowedDomains ?? [],
		alert: {
			enabled: Boolean(doc.alert?.enabled),
			subject: doc.alert?.subject ?? "",
			recipients: doc.alert?.recipients ?? [],
		},
		autoReply: {
			enabled: Boolean(doc.autoReply?.enabled),
			subject: doc.autoReply?.subject ?? "",
			body: doc.autoReply?.body ?? "",
		},
		contactSync: {
			enabled: Boolean(doc.contactSync?.enabled),
			tags: doc.contactSync?.tags ?? [],
			requireConsent: doc.contactSync?.requireConsent ?? true,
		},
		stats: {
			total: doc.stats?.total ?? 0,
			unread: doc.stats?.unread ?? 0,
			spam: doc.stats?.spam ?? 0,
		},
		lastSubmittedAt: toIso(doc.lastSubmittedAt),
		createdAt: toIso(doc.createdAt),
	};
}

function toSubmission(doc) {
	return {
		id: String(doc._id),
		formId: String(doc.formId),
		newsletterId: String(doc.newsletterId),
		status: doc.status,
		submitterEmail: doc.submitterEmail ?? null,
		submitterName: doc.submitterName ?? null,
		sourceDomain: doc.sourceDomain ?? null,
		data: doc.data ?? {},
		alertSentAt: toIso(doc.alertSentAt),
		autoReplySentAt: toIso(doc.autoReplySentAt),
		lastReply: doc.lastReply?.sentAt
			? { subject: doc.lastReply.subject ?? "", sentAt: toIso(doc.lastReply.sentAt), sentBy: doc.lastReply.sentBy ?? "" }
			: null,
		createdAt: toIso(doc.createdAt),
	};
}

async function findOwnedForm(account, id) {
	if (!isObjectIdString(String(id ?? ""))) return null;
	return Form.findOne(scopedNewsletter(account, { _id: id, deletedAt: null })).lean();
}

const listForms = defineAction({
	name: "list_forms",
	role: "admin",
	tryWithoutPlan: true,
	title: "List custom forms",
	group: GROUP,
	description: "Lists custom forms created for the newsletter, with their access key and submission counts.",
	http: { method: "GET", path: "/forms" },
	readOnly: true,
	input: z.object({ newsletter: newsletterFilterInput }),
	output: z.object({ forms: z.array(FormSchema) }),
	handler: async ({ account, input }) => {
		const newsletter = await findNewsletter(account, input.newsletter);
		const forms = await listNewsletterForms(account, newsletter._id);
		return { forms: forms.map(toForm) };
	},
});

const getFormAction = defineAction({
	name: "get_form",
	role: "admin",
	tryWithoutPlan: true,
	title: "Get a custom form",
	group: GROUP,
	description: "Reads one custom form's fields, endpoint key, alert settings, auto-reply config, and submission stats.",
	http: { method: "GET", path: "/forms/{id}" },
	readOnly: true,
	input: z.object({ id: idInput("form") }),
	output: FormSchema,
	handler: async ({ account, input }) => {
		const form = await findOwnedForm(account, input.id);
		if (!form) throw actionError("not_found", "Form not found");
		return toForm(form);
	},
});

const createFormAction = defineAction({
	name: "create_form",
	role: "admin",
	tryWithoutPlan: true,
	title: "Create a custom form",
	group: GROUP,
	description: "Creates a new custom Web3Forms-style form from a template (contact, lead, feedback, blank).",
	http: { method: "POST", path: "/forms", status: 201 },
	idempotent: false,
	input: z.object({
		newsletter: newsletterInput,
		name: z.string().trim().max(FORM_LIMITS.name).optional().describe("Display name for the form (defaults to the template name)"),
		template: z.enum(FORM_TEMPLATES.map(({ id }) => id)).optional().describe("Starter template: contact, lead, feedback, or blank"),
	}),
	output: FormSchema,
	handler: async ({ account, input }) => {
		const newsletter = await findNewsletter(account, input.newsletter);
		const created = await createFormRecord(account, newsletter, { template: input.template, name: input.name });
		return toForm(created);
	},
});

const updateFormAction = defineAction({
	name: "update_form",
	role: "admin",
	tryWithoutPlan: true,
	title: "Update a custom form",
	group: GROUP,
	description: "Updates a custom form's fields, alert email settings, auto-reply email, contact sync, and allowed domains.",
	http: { method: "PATCH", path: "/forms/{id}" },
	idempotent: true,
	input: z.object({
		id: idInput("form"),
		name: z.string().trim().max(FORM_LIMITS.name).optional().describe("Display name for the form"),
		enabled: z.boolean().optional().describe("Whether the form accepts public submissions"),
		fields: z.array(FormFieldSchema).max(FORM_LIMITS.maxFields).optional().describe("Form fields rendered on hosted forms and validated on submit"),
		buttonText: z.string().max(FORM_LIMITS.buttonText).optional().describe("Submit button label"),
		successMessage: z.string().max(FORM_LIMITS.successMessage).optional().describe("Confirmation message shown after submit"),
		redirectUrl: z.string().max(FORM_LIMITS.redirectUrl).optional().describe("Optional URL to redirect to after an HTML POST submission"),
		allowedDomains: z.array(z.string()).max(10).optional().describe("Domains allowed to submit to this form (empty allows any origin)"),
		alert: z
			.object({
				enabled: z.boolean().optional().describe("Send an email alert for every new submission"),
				subject: z.string().max(FORM_LIMITS.alertSubject).optional().describe("Email subject line for alert notifications"),
				recipients: z.array(z.string()).max(FORM_LIMITS.alertRecipients).optional().describe("Verified owner, team, or domain recipient emails"),
			})
			.optional()
			.describe("Owner alert email settings"),
		autoReply: z
			.object({
				enabled: z.boolean().optional().describe("Send an automatic confirmation email to the submitter"),
				subject: z.string().max(FORM_LIMITS.autoReplySubject).optional().describe("Auto-reply email subject"),
				body: z.string().max(FORM_LIMITS.autoReplyBody).optional().describe("Auto-reply email message body"),
			})
			.optional()
			.describe("Submitter auto-reply email settings"),
		contactSync: z
			.object({
				enabled: z.boolean().optional().describe("Upsert submitters with an email into newsletter contacts"),
				tags: z.array(tagInput).max(20).optional().describe("Tags to apply to synced contacts"),
				requireConsent: z.boolean().optional().describe("Only sync when a consent checkbox is checked"),
			})
			.optional()
			.describe("Contact syncing and automation entry settings"),
	}),
	output: FormSchema,
	handler: async ({ account, input }) => {
		const form = await findOwnedForm(account, input.id);
		if (!form) throw actionError("not_found", "Form not found");
		const updated = await updateFormRecord(account, form, input);
		return toForm(updated);
	},
});

const deleteFormAction = defineAction({
	name: "delete_form",
	role: "admin",
	tryWithoutPlan: true,
	title: "Delete a custom form",
	group: GROUP,
	description: "Disables and soft-deletes a custom form.",
	http: { method: "DELETE", path: "/forms/{id}" },
	destructive: true,
	idempotent: true,
	input: z.object({ id: idInput("form") }),
	output: z.object({ id: z.string(), deleted: z.literal(true) }),
	handler: async ({ account, input }) => {
		const deleted = await softDeleteForm(account, input.id);
		if (!deleted) throw actionError("not_found", "Form not found");
		return { id: String(deleted._id), deleted: true };
	},
});

const listFormSubmissionsAction = defineAction({
	name: "list_form_submissions",
	role: "admin",
	tryWithoutPlan: true,
	title: "List form submissions",
	group: GROUP,
	description: "Lists submissions received by a custom form, newest first.",
	http: { method: "GET", path: "/forms/{id}/submissions" },
	readOnly: true,
	input: z.object({
		id: idInput("form"),
		status: z.enum(["all", ...SUBMISSION_STATUSES]).optional().describe("Filter submissions by status: all, new, read, or spam"),
		search: z.string().max(100).optional().describe("Filter submissions by submitter name or email"),
		cursor: z.string().max(100).optional().describe("Pagination cursor from the previous page"),
	}),
	output: z.object({
		submissions: z.array(SubmissionSchema),
		nextCursor: z.string().nullable(),
	}),
	handler: async ({ account, input }) => {
		const form = await findOwnedForm(account, input.id);
		if (!form) throw actionError("not_found", "Form not found");
		const { submissions, nextCursor } = await listSubmissions(account, form._id, {
			status: input.status ?? null,
			search: input.search ?? "",
			before: input.cursor ?? null,
		});
		return { submissions: submissions.map(toSubmission), nextCursor };
	},
});

const updateFormSubmissionStatusAction = defineAction({
	name: "update_form_submission_status",
	role: "admin",
	tryWithoutPlan: true,
	title: "Update form submission status",
	group: GROUP,
	description: "Marks a form submission as new, read, or spam.",
	http: { method: "PATCH", path: "/forms/{id}/submissions/{submissionId}" },
	idempotent: true,
	input: z.object({
		id: idInput("form"),
		submissionId: idInput("submission"),
		status: z.enum(SUBMISSION_STATUSES).describe("Target submission status: new, read, or spam"),
	}),
	output: SubmissionSchema,
	handler: async ({ account, input }) => {
		const form = await findOwnedForm(account, input.id);
		if (!form) throw actionError("not_found", "Form not found");
		const updated = await setSubmissionStatus(account, form._id, input.submissionId, input.status);
		if (!updated) throw actionError("not_found", "Submission not found");
		return toSubmission(updated);
	},
});

const deleteFormSubmissionAction = defineAction({
	name: "delete_form_submission",
	role: "admin",
	tryWithoutPlan: true,
	title: "Delete a form submission",
	group: GROUP,
	description: "Permanently deletes one submission from a custom form inbox.",
	http: { method: "DELETE", path: "/forms/{id}/submissions/{submissionId}" },
	destructive: true,
	idempotent: true,
	input: z.object({ id: idInput("form"), submissionId: idInput("submission") }),
	output: z.object({ id: z.string(), deleted: z.literal(true) }),
	handler: async ({ account, input }) => {
		const form = await findOwnedForm(account, input.id);
		if (!form) throw actionError("not_found", "Form not found");
		const deleted = await deleteSubmissionRecord(account, form._id, input.submissionId);
		if (!deleted) throw actionError("not_found", "Submission not found");
		return { id: String(input.submissionId), deleted: true };
	},
});

const replyFormSubmissionAction = defineAction({
	name: "reply_form_submission",
	role: "admin",
	title: "Reply to a form submission",
	group: GROUP,
	description: "Sends a direct reply email from your verified sender domain to the person who submitted the form.",
	http: { method: "POST", path: "/forms/{id}/submissions/{submissionId}/reply" },
	openWorld: true,
	input: z.object({
		id: idInput("form"),
		submissionId: idInput("submission"),
		subject: z.string().trim().min(1).max(FORM_LIMITS.autoReplySubject).describe("Reply email subject"),
		body: z.string().trim().min(1).max(FORM_LIMITS.autoReplyBody).describe("Reply email body text"),
	}),
	output: SubmissionSchema,
	handler: async ({ account, user, input }) => {
		const updated = await replyToSubmission({
			account,
			user,
			formId: input.id,
			submissionId: input.submissionId,
			subject: input.subject,
			body: input.body,
		});
		return toSubmission(updated);
	},
});

export const formActions = [
	listForms,
	getFormAction,
	createFormAction,
	updateFormAction,
	deleteFormAction,
	listFormSubmissionsAction,
	updateFormSubmissionStatusAction,
	deleteFormSubmissionAction,
	replyFormSubmissionAction,
];
