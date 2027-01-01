import "server-only";
import { isValidObjectId } from "mongoose";
import { blockAccount, unblockAccount } from "@/lib/account-blocks";
import { findOwnerEmail } from "@/lib/accounts";
import { recordAdminAudit } from "@/lib/admin-audit";
import { APP_NAME, getAppUrl } from "@/lib/config";
import { connectDb } from "@/lib/db";
import {
	SUSPENDED_EXPORT_DAYS,
	WARN_DEADLINE_HOURS,
	buildEnforcementEmail,
	canTransitionEnforcement,
	normalizeEnforcementState,
} from "@/lib/enforcement-rules";
import { createExportToken } from "@/lib/export-token";
import { canSendPlatformEmail, sendPlatformEmail } from "@/lib/platform-email";
import Account from "@/models/Account";

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

function clean(value, max) {
	return String(value ?? "").trim().slice(0, max);
}

export function buildEnforcementLinks({ accountId, ownerEmail, exportTtlMs = SUSPENDED_EXPORT_DAYS * DAY_MS }) {
	const base = getAppUrl();
	const { token, expiresAt } = createExportToken({ accountId, ttlMs: exportTtlMs });
	const exportUrl = `${base}/api/v1/contacts/export.csv?token=${encodeURIComponent(token)}`;
	const appealParams = new URLSearchParams({ accountId: String(accountId) });
	if (ownerEmail) appealParams.set("email", ownerEmail);
	const appealUrl = `${base}/appeal?${appealParams.toString()}`;
	return { exportUrl, exportUntil: expiresAt, appealUrl };
}

// Moves an account through the fair-play enforcement ladder, syncs Account.status,
// emits an immutable AdminAuditLog entry, and emails the owner in plain language with
// guaranteed data-export and no-login appeal links.
export async function transitionEnforcement({
	accountId,
	toState,
	actor,
	reason,
	evidence,
	fixSteps,
	immediate = false,
	immediateReason = null,
	deadlineHours = WARN_DEADLINE_HOURS,
	exportDays = SUSPENDED_EXPORT_DAYS,
	now = new Date(),
}) {
	if (!isValidObjectId(accountId)) return { error: "Account not found" };
	await connectDb();
	const account = await Account.findById(accountId).select({ _id: 1, ownerId: 1, status: 1, pausedBy: 1, enforcement: 1 }).lean();
	if (!account) return { error: "Account not found" };

	const fromState = normalizeEnforcementState(account.enforcement?.state ?? (account.status === "paused" ? "paused" : "active"));
	const check = canTransitionEnforcement(fromState, toState, { immediate, immediateReason });
	if (!check.ok) return { error: check.error };

	const cleanReason = clean(reason, 300);
	const cleanEvidence = clean(evidence, 1000);
	const cleanFix = clean(fixSteps, 1000);
	if ((toState === "warned" || toState === "paused" || toState === "suspended") && !cleanReason) {
		return { error: "Provide a plain-language reason for the customer." };
	}

	const safeDeadlineHours = Math.min(Math.max(1, Number(deadlineHours) || WARN_DEADLINE_HOURS), 30 * 24);
	const safeExportDays = Math.min(Math.max(1, Number(exportDays) || SUSPENDED_EXPORT_DAYS), 30);

	// Synchronize sending block state safely with existing infrastructure.
	if (toState === "paused" || toState === "suspended") {
		if (account.status !== "paused") {
			await blockAccount(accountId, { reason: cleanReason, by: "admin", detail: `Enforcement -> ${toState} by ${actor}` });
		}
	} else if ((toState === "reinstated" || toState === "active") && account.status === "paused") {
		try {
			await unblockAccount(accountId);
		} catch (error) {
			return { error: `Account stays blocked because provider did not resume it: ${error.message}` };
		}
	}

	const deadlineAt = toState === "warned" ? new Date(now.getTime() + safeDeadlineHours * HOUR_MS) : undefined;
	const exportUntil = toState === "suspended" ? new Date(now.getTime() + safeExportDays * DAY_MS) : undefined;
	const next = {
		state: toState,
		...(cleanReason && { reason: cleanReason }),
		...(cleanEvidence && { evidence: cleanEvidence }),
		...(cleanFix && { fixSteps: cleanFix }),
		...(immediate && immediateReason && toState === "paused" && { immediateReason }),
		...(deadlineAt && { deadlineAt }),
		...(exportUntil && { exportUntil }),
		updatedAt: now,
		updatedBy: clean(actor, 320),
	};

	await Account.updateOne({ _id: accountId }, { $set: { enforcement: next } });
	await recordAdminAudit({
		actor: clean(actor, 320),
		action: `enforcement.${toState}`,
		targetType: "account",
		targetId: String(accountId),
		before: { state: fromState, status: account.status },
		after: { state: toState, deadlineAt: deadlineAt?.toISOString() ?? null, exportUntil: exportUntil?.toISOString() ?? null, immediate: Boolean(immediate) },
		reason: cleanReason || undefined,
	});

	const ownerEmail = await findOwnerEmail(accountId).catch(() => null);
	const links = buildEnforcementLinks({
		accountId,
		ownerEmail,
		exportTtlMs: safeExportDays * DAY_MS,
	});

	let emailSent = false;
	if (ownerEmail && canSendPlatformEmail()) {
		const email = buildEnforcementEmail({
			appName: APP_NAME,
			state: toState,
			reason: cleanReason,
			evidence: cleanEvidence,
			fixSteps: cleanFix,
			deadlineAt,
			exportUrl: links.exportUrl,
			exportUntil: toState === "suspended" ? exportUntil : null,
			appealUrl: links.appealUrl,
			immediateReason: immediate ? immediateReason : null,
		});
		try {
			await sendPlatformEmail({ to: ownerEmail, subject: email.subject, text: email.text, html: email.html });
			emailSent = true;
		} catch (error) {
			console.error(`[enforcement] Email failed for account ${accountId}:`, error.message);
		}
	}

	console.info(`[enforcement] ${actor} moved account ${accountId} from ${fromState} to ${toState}`);
	return { ok: true, enforcement: next, exportUrl: links.exportUrl, appealUrl: links.appealUrl, emailSent };
}

export async function listEnforcementCases({ limit = 50 } = {}) {
	await connectDb();
	const accounts = await Account.find({
		$or: [{ "enforcement.state": { $in: ["warned", "paused", "suspended", "reinstated"] } }, { status: "paused" }],
	})
		.sort({ "enforcement.updatedAt": -1, pausedAt: -1, updatedAt: -1 })
		.limit(limit)
		.select({ _id: 1, status: 1, pausedAt: 1, pauseReason: 1, pausedBy: 1, enforcement: 1 })
		.lean();
	return accounts.map((acc) => ({
		accountId: String(acc._id),
		state: normalizeEnforcementState(acc.enforcement?.state ?? (acc.status === "paused" ? "paused" : "active")),
		status: acc.status,
		reason: acc.enforcement?.reason ?? acc.pauseReason ?? "",
		evidence: acc.enforcement?.evidence ?? "",
		fixSteps: acc.enforcement?.fixSteps ?? "",
		deadlineAt: acc.enforcement?.deadlineAt ?? null,
		exportUntil: acc.enforcement?.exportUntil ?? null,
		updatedAt: acc.enforcement?.updatedAt ?? acc.pausedAt ?? null,
		updatedBy: acc.enforcement?.updatedBy ?? acc.pausedBy ?? null,
	}));
}
