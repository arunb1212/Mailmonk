import "server-only";
import { isValidObjectId } from "mongoose";
import { blockAccount, unblockAccount } from "@/lib/account-blocks";
import { setAccountBetaMeta } from "@/lib/accounts";
import { recordAdminAudit } from "@/lib/admin-audit";
import { addAllowlistEntry, markWaitlistInvited, removeAllowlistEntry } from "@/lib/allowlist";
import { APP_NAME, getAppUrl } from "@/lib/config";
import { connectDb } from "@/lib/db";
import { canSendPlatformEmail, sendPlatformEmail } from "@/lib/platform-email";
import Account from "@/models/Account";
import AppealRequest from "@/models/AppealRequest";

const MAX_REASON_LENGTH = 200;

export async function adminBlockAccount({ admin, accountId, reason }) {
	if (!isValidObjectId(accountId)) return { error: "Account not found" };
	await connectDb();
	const current = await Account.findById(accountId).select({ status: 1, pausedBy: 1, pauseReason: 1 }).lean();
	if (!current) return { error: "Account not found" };
	const text = String(reason ?? "").trim().slice(0, MAX_REASON_LENGTH);
	const isBlocked = await blockAccount(accountId, { reason: text, by: "admin", detail: `Blocked by ${admin.email}` });
	if (!isBlocked) return { error: "Already blocked" };
	await recordAdminAudit({
		actor: admin.email,
		action: "account.block",
		targetType: "account",
		targetId: String(accountId),
		before: { status: current.status, pausedBy: current.pausedBy ?? null },
		after: { status: "paused", pausedBy: "admin" },
		reason: text || undefined,
	});
	console.info(`[admin] ${admin.email} blocked account ${accountId}`);
	return { ok: true };
}

export async function adminUnblockAccount({ admin, accountId }) {
	if (!isValidObjectId(accountId)) return { error: "Account not found" };
	await connectDb();
	const current = await Account.findById(accountId).select({ status: 1, pausedBy: 1, pauseReason: 1 }).lean();
	if (!current) return { error: "Account not found" };
	try {
		if (!(await unblockAccount(accountId))) return { error: "Not blocked" };
	} catch (error) {
		console.error(`[admin] The provider didn't resume account ${accountId}:`, error);
		return { error: `Still blocked, the tenant wasn't resumed: ${error.message}` };
	}
	await recordAdminAudit({
		actor: admin.email,
		action: "account.unblock",
		targetType: "account",
		targetId: String(accountId),
		before: { status: current.status, pausedBy: current.pausedBy ?? null, pauseReason: current.pauseReason ?? null },
		after: { status: "active", pausedBy: null },
	});
	console.info(`[admin] ${admin.email} unblocked account ${accountId}`);
	return { ok: true };
}

export async function adminSaveAccountMeta({ admin, accountId, planLabel, adminNotes }) {
	if (!isValidObjectId(accountId)) return { error: "Account not found" };
	const updated = await setAccountBetaMeta(accountId, { planLabel, adminNotes });
	if (!updated) return { error: "Account not found" };
	await recordAdminAudit({
		actor: admin.email,
		action: "account.meta",
		targetType: "account",
		targetId: String(accountId),
		before: updated.before,
		after: updated.after,
	});
	console.info(`[admin] ${admin.email} updated beta metadata for account ${accountId}`);
	return { ok: true, ...updated };
}

export async function adminAddAllowlist({ admin, email, note }) {
	try {
		const { entry, created, before } = await addAllowlistEntry({ email, note, addedBy: admin.email });
		await recordAdminAudit({
			actor: admin.email,
			action: "allowlist.add",
			targetType: "allowlist",
			targetId: entry.email,
			before,
			after: { email: entry.email, note: entry.note ?? null },
		});
		console.info(`[admin] ${admin.email} ${created ? "added" : "updated"} allowlist entry ${entry.email}`);
		return { ok: true, entry, created };
	} catch (error) {
		return { error: error.message || "Enter a valid email address or @domain" };
	}
}

export async function adminRemoveAllowlist({ admin, target }) {
	const removed = await removeAllowlistEntry(target);
	if (!removed) return { error: "Allowlist entry not found" };
	await recordAdminAudit({
		actor: admin.email,
		action: "allowlist.remove",
		targetType: "allowlist",
		targetId: removed.email,
		before: { email: removed.email, note: removed.note ?? null },
		after: null,
	});
	console.info(`[admin] ${admin.email} removed allowlist entry ${removed.email}`);
	return { ok: true, removed };
}

export async function adminApproveWaitlist({ admin, email }) {
	const added = await adminAddAllowlist({ admin, email, note: "Approved from waitlist" });
	if (added.error) return added;
	await markWaitlistInvited(added.entry.email);
	if (canSendPlatformEmail()) {
		const signinUrl = `${getAppUrl()}/signin`;
		sendPlatformEmail({
			to: added.entry.email,
			subject: `Your ${APP_NAME} beta invite is ready`,
			text: `Your email has been approved for early access to ${APP_NAME}.\n\nSign in anytime at ${signinUrl} using this address.`,
		}).catch((error) => console.error("[waitlist] Invite email failed:", error.message));
	}
	return { ok: true, email: added.entry.email };
}

export async function adminUpdateAppeal({ admin, appealId, status }) {
	if (!isValidObjectId(appealId)) return { error: "Appeal not found" };
	if (status !== "resolved" && status !== "dismissed") return { error: "Invalid decision" };
	await connectDb();
	const current = await AppealRequest.findById(appealId).lean();
	if (!current) return { error: "Appeal not found" };
	const updated = await AppealRequest.findByIdAndUpdate(
		appealId,
		{ $set: { status, reviewedBy: admin.email, reviewedAt: new Date() } },
		{ returnDocument: "after", lean: true }
	);
	await recordAdminAudit({
		actor: admin.email,
		action: `appeal.${status}`,
		targetType: "appeal",
		targetId: String(appealId),
		before: { status: current.status },
		after: { status: updated.status },
	});
	return { ok: true, appeal: updated };
}
