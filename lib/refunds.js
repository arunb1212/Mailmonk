import "server-only";
import { isValidObjectId } from "mongoose";
import { recordAdminAudit } from "@/lib/admin-audit";
import { getCreditSummary, refundCredits } from "@/lib/credits";
import { connectDb } from "@/lib/db";
import { DEFAULT_CURRENCY } from "@/lib/credit-rules";
import { calculateProratedRefund } from "@/lib/refund-rules";
import Account from "@/models/Account";
import RefundRequest from "@/models/RefundRequest";

export async function requestCreditRefund({ accountId, requestedBy, credits, currency = DEFAULT_CURRENCY, reason = "" }) {
	if (!isValidObjectId(accountId)) return { error: "Account not found" };
	const requested = Math.trunc(Number(credits));
	if (!Number.isInteger(requested) || requested <= 0) {
		return { error: "Enter a whole number of credits greater than 0" };
	}
	const cleanReason = String(reason ?? "").trim().slice(0, 500);
	if (!cleanReason) return { error: "Please briefly explain why you're requesting a refund" };

	await connectDb();
	const summary = await getCreditSummary(accountId, { currency, historyLimit: 0 });
	if (requested > summary.availableCredits) {
		return { error: `You can refund at most ${summary.availableCredits.toLocaleString()} available credits.` };
	}

	const pending = await RefundRequest.find({ accountId, status: "pending" }).select({ credits: 1 }).lean();
	const pendingCredits = pending.reduce((sum, item) => sum + (item.credits || 0), 0);
	if (requested + pendingCredits > summary.availableCredits) {
		return { error: `You already have ${pendingCredits.toLocaleString()} credits in pending refund requests.` };
	}

	const calc = calculateProratedRefund({ unusedCredits: requested, currency: summary.currency });
	const doc = await RefundRequest.create({
		accountId,
		requestedBy: String(requestedBy ?? "").trim().slice(0, 320),
		credits: calc.credits,
		amountMinor: calc.netMinor,
		currency: calc.currency,
		reason: cleanReason,
		status: "pending",
	});
	return { ok: true, request: doc.toObject(), estimate: calc };
}

export async function decideRefundRequest({ admin, requestId, decision }) {
	if (!isValidObjectId(requestId)) return { error: "Refund request not found" };
	if (decision !== "approved" && decision !== "rejected") return { error: "Invalid decision" };
	await connectDb();
	const current = await RefundRequest.findById(requestId).lean();
	if (!current) return { error: "Refund request not found" };
	if (current.status !== "pending") return { error: "This refund request is already decided" };

	if (decision === "approved") {
		const ledger = await refundCredits({
			accountId: current.accountId,
			credits: current.credits,
			currency: current.currency,
			idempotencyKey: `refund-req:${requestId}`,
			reason: `Approved refund request #${requestId}: ${current.reason || "Unused prepaid credits"}`,
			actor: admin.email,
		});
		if (ledger?.error) return ledger;
	}

	const updated = await RefundRequest.findByIdAndUpdate(
		requestId,
		{ $set: { status: decision, reviewedBy: admin.email, reviewedAt: new Date() } },
		{ returnDocument: "after", lean: true }
	);
	await recordAdminAudit({
		actor: admin.email,
		action: `refund.${decision}`,
		targetType: "refund",
		targetId: String(requestId),
		before: { status: current.status },
		after: { status: updated.status, credits: current.credits, currency: current.currency },
		reason: current.reason || undefined,
	});
	return { ok: true, request: updated };
}

export async function listRefundRequests({ limit = 50 } = {}) {
	await connectDb();
	return RefundRequest.find({}).sort({ status: 1, createdAt: -1 }).limit(limit).lean();
}

export async function listUserRefundRequests(accountId, { limit = 10 } = {}) {
	if (!isValidObjectId(accountId)) return [];
	await connectDb();
	return RefundRequest.find({ accountId }).sort({ createdAt: -1 }).limit(limit).lean();
}

// One-click cancel/pause helper (C10): no retention maze, paused billing never resumes automatically.
export async function cancelBillingOneClick({ accountId, actor }) {
	if (!isValidObjectId(accountId)) return { error: "Account not found" };
	await connectDb();
	const account = await Account.findById(accountId).select({ _id: 1, cancelAt: 1, currentPeriodEnd: 1, subscriptionStatus: 1 }).lean();
	if (!account) return { error: "Account not found" };
	if (account.cancelAt) return { ok: true, alreadyCanceled: true, cancelAt: account.cancelAt };
	const cancelAt = account.currentPeriodEnd ? new Date(account.currentPeriodEnd) : new Date();
	await Account.updateOne({ _id: accountId }, { $set: { cancelAt } });
	await recordAdminAudit({
		actor: String(actor ?? "owner").trim().slice(0, 320),
		action: "billing.one_click_cancel",
		targetType: "account",
		targetId: String(accountId),
		before: { cancelAt: null, subscriptionStatus: account.subscriptionStatus ?? null },
		after: { cancelAt: cancelAt.toISOString() },
	});
	return { ok: true, alreadyCanceled: false, cancelAt };
}

export async function listAbuseReviewQueue({ limit = 50 } = {}) {
	await connectDb();
	return Account.find({
		"abuseReview.status": { $in: ["pending_review", "flagged"] },
	})
		.sort({ createdAt: -1 })
		.limit(limit)
		.select({ _id: 1, status: 1, createdAt: 1, abuseReview: 1, onboarding: 1 })
		.lean();
}

export async function decideAbuseReview({ admin, accountId, status, note = "" }) {
	if (!isValidObjectId(accountId)) return { error: "Account not found" };
	if (!["approved", "pending_review", "flagged"].includes(status)) return { error: "Invalid review status" };
	await connectDb();
	const current = await Account.findById(accountId).select({ abuseReview: 1 }).lean();
	if (!current) return { error: "Account not found" };
	const cleanNote = String(note ?? "").trim().slice(0, 500);
	await Account.updateOne(
		{ _id: accountId },
		{
			$set: {
				abuseReview: {
					status,
					reviewedBy: admin.email,
					reviewedAt: new Date(),
					...(cleanNote && { note: cleanNote }),
				},
			},
		}
	);
	await recordAdminAudit({
		actor: admin.email,
		action: `abuse_review.${status}`,
		targetType: "account",
		targetId: String(accountId),
		before: { status: current.abuseReview?.status ?? "approved" },
		after: { status },
		reason: cleanNote || undefined,
	});
	return { ok: true, status };
}
