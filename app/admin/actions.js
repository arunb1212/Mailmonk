"use server";

import { isValidObjectId } from "mongoose";
import { revalidatePath } from "next/cache";
import { setLimitOverrides } from "@/lib/accounts";
import { dismissAlertType, dismissAttention, getAttentionDetails } from "@/lib/admin-alerts";
import { recordAdminAudit } from "@/lib/admin-audit";
import {
	adminAddAllowlist,
	adminApproveWaitlist,
	adminBlockAccount,
	adminRemoveAllowlist,
	adminSaveAccountMeta,
	adminUnblockAccount,
	adminUpdateAppeal,
} from "@/lib/admin-ops";
import { requireAdmin } from "@/lib/auth";
import { grantFreePlan, revokeFreePlan } from "@/lib/billing";
import { isCloud } from "@/lib/config";
import { approveAutomationEmailReview, approveReview, approveSignupEmailReview, rejectAutomationEmailReview, rejectReview, rejectSignupEmailReview } from "@/lib/content-review-decisions";
import { adjustCredits, refundCredits, topUpCredits } from "@/lib/credits";
import { transitionEnforcement } from "@/lib/enforcement";
import { decideAbuseReview, decideRefundRequest } from "@/lib/refunds";
import { getGlobalSuppression, removeGlobalSuppression } from "@/lib/global-suppressions";
import { getPlan } from "@/lib/plans";
import { serialize } from "@/lib/serialize";
import { normalizeEmail } from "@/lib/validation";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Empty means the plan's number; anything else must be a whole number.
function readLimit(value) {
	const text = String(value ?? "")
		.replaceAll(",", "")
		.trim();
	if (!text) return undefined;
	const number = Number(text);
	return Number.isInteger(number) && number >= 0 ? number : Number.NaN;
}

// A day from the date field: the plan ends as that day starts, at midnight UTC. Empty means no end.
function readEndDate(value) {
	const text = String(value ?? "").trim();
	if (!text) return null;
	return DATE_PATTERN.test(text) ? new Date(`${text}T00:00:00Z`) : new Date(Number.NaN);
}

// An item of "Needs a look" (kind: alert, account or campaign) for its dialog: what happened, who was told, and
// what happened around it.
export async function loadAttention(kind, id) {
	await requireAdmin();
	const details = await getAttentionDetails({ kind: String(kind), id: String(id) });
	return details ? { details: serialize(details) } : { error: "Not found" };
}

// It leaves "Needs a look" until it happens again.
export async function dismissAttentionAction(kind, id) {
	const admin = await requireAdmin();
	if (!(await dismissAttention({ kind: String(kind), id: String(id), by: admin.email }))) return { error: "Not found" };
	await recordAdminAudit({
		actor: admin.email,
		action: "attention.dismiss",
		targetType: String(kind),
		targetId: String(id),
	});
	console.info(`[admin] ${admin.email} dismissed ${kind} ${id}`);
	revalidatePath("/admin");
	return { ok: true };
}

// The alert and every other one of its kind still showing.
export async function dismissAlertTypeAction(id) {
	const admin = await requireAdmin();
	const count = await dismissAlertType({ id: String(id), by: admin.email });
	if (count === null) return { error: "Not found" };
	await recordAdminAudit({
		actor: admin.email,
		action: "alert_type.dismiss",
		targetType: "alert",
		targetId: String(id),
		after: { count },
	});
	console.info(`[admin] ${admin.email} dismissed ${count} alerts like ${id}`);
	revalidatePath("/admin");
	return { ok: true, count };
}

// reason: what the account's owner reads on their dashboard.
export async function blockAccountAction(accountId, reason) {
	const admin = await requireAdmin();
	const result = await adminBlockAccount({ admin, accountId, reason });
	if (result.ok) revalidatePath("/admin");
	return result;
}

// An issue the content check held (lib/content-review.js): approving sends it now, as its owner sent it.
export async function approveContentReview(campaignId) {
	const admin = await requireAdmin();
	if (!isValidObjectId(campaignId)) return { error: "Campaign not found" };
	const result = await approveReview({ campaignId: String(campaignId), admin });
	if (result?.ok) {
		await recordAdminAudit({
			actor: admin.email,
			action: "content_review.approve",
			targetType: "campaign",
			targetId: String(campaignId),
		});
	}
	revalidatePath("/admin");
	revalidatePath(`/admin/campaigns/${campaignId}`);
	return result;
}

// note: what its owner reads. block: the account too, as blocking it from the admin page does.
export async function rejectContentReview(campaignId, { note, block } = {}) {
	const admin = await requireAdmin();
	if (!isValidObjectId(campaignId)) return { error: "Campaign not found" };
	const reason = typeof note === "string" ? note : "";
	const result = await rejectReview({ campaignId: String(campaignId), admin, note: reason, block: block === true });
	if (result?.ok) {
		await recordAdminAudit({
			actor: admin.email,
			action: "content_review.reject",
			targetType: "campaign",
			targetId: String(campaignId),
			after: { block: block === true },
			reason: reason || undefined,
		});
	}
	revalidatePath("/admin");
	revalidatePath(`/admin/campaigns/${campaignId}`);
	return result;
}

// A newsletter's own welcome, confirmation or last-chance email the content check holds (lib/signup-email-review.js):
// approving lets it go out.
export async function approveSignupEmail(newsletterId, kind) {
	const admin = await requireAdmin();
	if (!isValidObjectId(newsletterId)) return { error: "Newsletter not found" };
	const result = await approveSignupEmailReview({ newsletterId: String(newsletterId), kind: String(kind), admin });
	if (result?.ok) {
		await recordAdminAudit({
			actor: admin.email,
			action: "signup_email.approve",
			targetType: "newsletter",
			targetId: `${newsletterId}:${kind}`,
		});
	}
	revalidatePath("/admin");
	revalidatePath(`/admin/newsletters/${newsletterId}`);
	return result;
}

// note: what its owner reads. block: the account too.
export async function rejectSignupEmail(newsletterId, kind, { note, block } = {}) {
	const admin = await requireAdmin();
	if (!isValidObjectId(newsletterId)) return { error: "Newsletter not found" };
	const reason = typeof note === "string" ? note : "";
	const result = await rejectSignupEmailReview({
		newsletterId: String(newsletterId),
		kind: String(kind),
		admin,
		note: reason,
		block: block === true,
	});
	if (result?.ok) {
		await recordAdminAudit({
			actor: admin.email,
			action: "signup_email.reject",
			targetType: "newsletter",
			targetId: `${newsletterId}:${kind}`,
			after: { block: block === true },
			reason: reason || undefined,
		});
	}
	revalidatePath("/admin");
	revalidatePath(`/admin/newsletters/${newsletterId}`);
	return result;
}

export async function approveAutomationEmail(automationId, stepId) {
	const admin = await requireAdmin();
	if (!isValidObjectId(automationId) || !isValidObjectId(stepId)) return { error: "Automation not found" };
	const result = await approveAutomationEmailReview({ automationId: String(automationId), stepId: String(stepId), admin });
	if (result?.ok) {
		await recordAdminAudit({
			actor: admin.email,
			action: "automation_email.approve",
			targetType: "automation",
			targetId: `${automationId}:${stepId}`,
		});
	}
	revalidatePath("/admin");
	revalidatePath(`/admin/automations/${automationId}`);
	return result;
}

export async function rejectAutomationEmail(automationId, stepId, { note, block } = {}) {
	const admin = await requireAdmin();
	if (!isValidObjectId(automationId) || !isValidObjectId(stepId)) return { error: "Automation not found" };
	const reason = typeof note === "string" ? note : "";
	const result = await rejectAutomationEmailReview({
		automationId: String(automationId),
		stepId: String(stepId),
		admin,
		note: reason,
		block: block === true,
	});
	if (result?.ok) {
		await recordAdminAudit({
			actor: admin.email,
			action: "automation_email.reject",
			targetType: "automation",
			targetId: `${automationId}:${stepId}`,
			after: { block: block === true },
			reason: reason || undefined,
		});
	}
	revalidatePath("/admin");
	revalidatePath(`/admin/automations/${automationId}`);
	return result;
}

// The only way a block ends. Its campaigns stay paused until their owner resumes them.
export async function unblockAccountAction(accountId) {
	const admin = await requireAdmin();
	const result = await adminUnblockAccount({ admin, accountId });
	if (result.ok) revalidatePath("/admin");
	return result;
}

export async function saveLimits(_state, formData) {
	const admin = await requireAdmin();
	const accountId = String(formData.get("accountId") ?? "");
	if (!isValidObjectId(accountId)) return { error: "Account not found" };
	const limits = { emailsPerMonth: readLimit(formData.get("emailsPerMonth")), subscribers: readLimit(formData.get("subscribers")) };
	if (Object.values(limits).some(Number.isNaN)) return { error: "Use whole numbers, or leave empty for the plan's" };

	if (!(await setLimitOverrides(accountId, limits))) return { error: "Account not found" };
	await recordAdminAudit({
		actor: admin.email,
		action: "account.limits",
		targetType: "account",
		targetId: accountId,
		after: limits,
	});
	console.info(`[admin] ${admin.email} set limits for account ${accountId}: ${JSON.stringify(limits)}`);
	revalidatePath("/admin");
	return { ok: true, savedAt: Date.now() };
}

export async function saveAccountMetaAction(_state, formData) {
	const admin = await requireAdmin();
	const accountId = String(formData.get("accountId") ?? "");
	const planLabel = String(formData.get("planLabel") ?? "");
	const adminNotes = String(formData.get("adminNotes") ?? "");
	const result = await adminSaveAccountMeta({ admin, accountId, planLabel, adminNotes });
	if (result.error) return { error: result.error };
	revalidatePath("/admin");
	return { ok: true, savedAt: Date.now() };
}

export async function addAllowlistAction(_state, formData) {
	const admin = await requireAdmin();
	const email = String(formData.get("email") ?? "");
	const note = String(formData.get("note") ?? "");
	const result = await adminAddAllowlist({ admin, email, note });
	if (result.error) return { error: result.error };
	revalidatePath("/admin");
	return { ok: true, savedAt: Date.now(), email: result.entry.email };
}

export async function removeAllowlistAction(target) {
	const admin = await requireAdmin();
	const result = await adminRemoveAllowlist({ admin, target });
	if (result.ok) revalidatePath("/admin");
	return result;
}

export async function approveWaitlistAction(email) {
	const admin = await requireAdmin();
	const result = await adminApproveWaitlist({ admin, email: String(email ?? "") });
	if (result.ok) revalidatePath("/admin");
	return result;
}

export async function updateAppealAction(appealId, status) {
	const admin = await requireAdmin();
	const result = await adminUpdateAppeal({ admin, appealId: String(appealId ?? ""), status: String(status ?? "") });
	if (result.ok) revalidatePath("/admin");
	return result;
}

export async function giveFreePlan(_state, formData) {
	const admin = await requireAdmin();
	if (!isCloud()) return { error: "There are no plans on a self-hosted server" };
	const accountId = String(formData.get("accountId") ?? "");
	if (!isValidObjectId(accountId)) return { error: "Account not found" };
	const plan = getPlan(String(formData.get("plan") ?? ""));
	if (!plan) return { error: "Pick a plan" };
	const until = readEndDate(formData.get("until"));
	if (until && !(until > new Date())) return { error: "Pick an end date after today, or none" };

	if (!(await grantFreePlan({ accountId, plan: plan.id, until, by: admin.email }))) return { error: "Account not found" };
	await recordAdminAudit({
		actor: admin.email,
		action: "account.comp_grant",
		targetType: "account",
		targetId: accountId,
		after: { plan: plan.id, until: until?.toISOString() ?? null },
	});
	console.info(`[admin] ${admin.email} gave account ${accountId} a free ${plan.name} plan${until ? ` until ${until.toISOString()}` : ""}`);
	revalidatePath("/admin");
	return { ok: true, savedAt: Date.now() };
}

export async function endFreePlan(accountId) {
	const admin = await requireAdmin();
	if (!isValidObjectId(accountId)) return { error: "Account not found" };
	if (!(await revokeFreePlan(accountId))) return { error: "No free plan to end" };
	await recordAdminAudit({
		actor: admin.email,
		action: "account.comp_revoke",
		targetType: "account",
		targetId: accountId,
	});
	console.info(`[admin] ${admin.email} ended the free plan of account ${accountId}`);
	revalidatePath("/admin");
	return { ok: true };
}

// Approves or rejects a pro-rated unused credit refund request (C10).
export async function decideRefundAction(requestId, decision) {
	const admin = await requireAdmin();
	const result = await decideRefundRequest({ admin, requestId, decision });
	if (result.ok) {
		revalidatePath("/admin");
		revalidatePath("/billing");
	}
	return result;
}

// Updates a workspace's public signup abuse review state (C15).
export async function decideAbuseReviewAction({ accountId, status, note }) {
	const admin = await requireAdmin();
	const result = await decideAbuseReview({ admin, accountId, status, note });
	if (result.ok) revalidatePath("/admin");
	return result;
}

// Records a manual top-up, goodwill adjustment, or refund in the append-only credit ledger (C4).
export async function addCreditEntryAction({ accountId, mode, credits, currency, referenceId, reason }) {
	const admin = await requireAdmin();
	const opts = { accountId, credits, currency, referenceId, reason, actor: admin.email };
	let result;
	if (mode === "TOPUP") result = await topUpCredits({ ...opts, idempotencyKey: referenceId ? `topup:${referenceId}` : undefined });
	else if (mode === "ADJUSTMENT") result = await adjustCredits(opts);
	else if (mode === "REFUND") result = await refundCredits({ ...opts, idempotencyKey: referenceId ? `refund:${referenceId}` : undefined });
	else return { error: "Invalid credit entry type" };
	if (result.ok) {
		revalidatePath("/admin");
		revalidatePath("/billing");
	}
	return result;
}

// Moves an account through the fair-play enforcement ladder (C7): warned -> paused -> suspended -> reinstated.
export async function transitionEnforcementAction(input) {
	const admin = await requireAdmin();
	const result = await transitionEnforcement({ ...input, actor: admin.email });
	if (result.ok) revalidatePath("/admin");
	return result;
}

// The never-email list's entry for an address. The address is a reader's, so the logs never name it.
export async function findUndeliverableAddress(email) {
	await requireAdmin();
	const address = normalizeEmail(email);
	if (!address) return { error: "Enter a valid email" };
	const entry = await getGlobalSuppression(address);
	if (!entry) return { email: address, entry: null };
	const { reason, detail, createdAt, expiresAt } = entry;
	return { email: address, entry: { reason, detail: detail ?? null, listedAt: createdAt.toISOString(), expiresAt: expiresAt?.toISOString() ?? null } };
}

// For a false positive: the contacts the list stopped with this address, in every account, are active again.
export async function removeUndeliverableAddress(email) {
	const admin = await requireAdmin();
	const address = normalizeEmail(email);
	if (!address) return { error: "Enter a valid email" };
	const removed = await removeGlobalSuppression(address);
	if (!removed) return { error: "Not on the list" };
	await recordAdminAudit({
		actor: admin.email,
		action: "suppression.remove",
		targetType: "suppression",
		targetId: "redacted",
		after: { restored: removed.restored },
	});
	console.info(`[admin] ${admin.email} took an address off the never-email list: ${removed.restored} contacts active again`);
	revalidatePath("/admin");
	return { ok: true, restored: removed.restored };
}
