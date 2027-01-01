import "server-only";
import { isValidObjectId } from "mongoose";
import { recordAdminAudit } from "@/lib/admin-audit";
import { connectDb } from "@/lib/db";
import {
	DEFAULT_CURRENCY,
	LOW_BALANCE_CREDITS,
	SUPPORTED_CURRENCIES,
	calculateHoldSettlement,
	creditsToMinorUnits,
	formatMinorUnits,
	summarizeLedger,
} from "@/lib/credit-rules";
import CreditLedger from "@/models/CreditLedger";

function normalizeCurrency(currency) {
	return SUPPORTED_CURRENCIES.includes(currency) ? currency : DEFAULT_CURRENCY;
}

export async function hasCreditWallet(accountId) {
	if (!isValidObjectId(accountId)) return false;
	await connectDb();
	return Boolean(await CreditLedger.exists({ accountId }));
}

export async function getCreditSummary(accountId, { currency = DEFAULT_CURRENCY, historyLimit = 20 } = {}) {
	if (!isValidObjectId(accountId)) return summarizeLedger([], { currency });
	await connectDb();
	const safeCurrency = normalizeCurrency(currency);
	const entries = await CreditLedger.find({ accountId })
		.sort({ createdAt: -1, _id: -1 })
		.select({ type: 1, credits: 1, amountMinor: 1, currency: 1, referenceType: 1, referenceId: 1, reason: 1, actor: 1, createdAt: 1 })
		.lean();
	const summary = summarizeLedger(entries, { currency: safeCurrency, lowBalanceCredits: LOW_BALANCE_CREDITS });
	return {
		...summary,
		recentEntries: entries.slice(0, historyLimit).map((item) => ({
			id: String(item._id),
			type: item.type,
			credits: item.credits,
			amountMinor: item.amountMinor,
			currency: item.currency ?? safeCurrency,
			formattedAmount: formatMinorUnits(item.amountMinor, item.currency ?? safeCurrency),
			referenceType: item.referenceType,
			referenceId: item.referenceId ?? null,
			reason: item.reason ?? "",
			actor: item.actor ?? "",
			createdAt: item.createdAt,
		})),
	};
}

// Appends one immutable entry. Enforces idempotencyKey uniqueness and the prepaid hard cap (never negative on spend/hold/refund).
export async function appendLedgerEntry({
	accountId,
	type,
	credits,
	currency = DEFAULT_CURRENCY,
	referenceType = "admin",
	referenceId = null,
	idempotencyKey = null,
	reason = "",
	actor = "system",
	enforceBalance = true,
}) {
	if (!isValidObjectId(accountId)) return { error: "Account not found" };
	const signedCredits = Math.trunc(Number(credits));
	if (!Number.isInteger(signedCredits) || signedCredits === 0) {
		return { error: "Enter a non-zero whole number of credits" };
	}
	const safeCurrency = normalizeCurrency(currency);
	const cleanReason = String(reason ?? "").trim().slice(0, 500);
	if ((type === "ADJUSTMENT" || type === "REFUND") && !cleanReason) {
		return { error: "A reason is required for adjustments and refunds" };
	}

	await connectDb();
	if (idempotencyKey) {
		const existing = await CreditLedger.findOne({ idempotencyKey }).lean();
		if (existing) return { ok: true, duplicate: true, entry: existing };
	}

	// Hard cap: block negative debits that would push balance below zero.
	if (enforceBalance && signedCredits < 0) {
		const current = await getCreditSummary(accountId, { currency: safeCurrency, historyLimit: 0 });
		if (current.availableCredits + signedCredits < 0) {
			return { error: `Insufficient credits (${current.availableCredits.toLocaleString()} available)` };
		}
	}

	const amountMinor = creditsToMinorUnits(signedCredits, safeCurrency);
	try {
		const doc = await CreditLedger.create({
			accountId,
			type,
			credits: signedCredits,
			amountMinor,
			currency: safeCurrency,
			referenceType,
			...(referenceId && { referenceId: String(referenceId).slice(0, 160) }),
			...(idempotencyKey && { idempotencyKey: String(idempotencyKey).slice(0, 200) }),
			...(cleanReason && { reason: cleanReason }),
			...(actor && { actor: String(actor).trim().slice(0, 320) }),
		});
		return { ok: true, duplicate: false, entry: doc.toObject() };
	} catch (error) {
		// Race-safe idempotency fallback on duplicate key error.
		if (error?.code === 11000 && idempotencyKey) {
			const existing = await CreditLedger.findOne({ idempotencyKey }).lean();
			if (existing) return { ok: true, duplicate: true, entry: existing };
		}
		throw error;
	}
}

export async function topUpCredits({ accountId, credits, currency = DEFAULT_CURRENCY, referenceId, idempotencyKey, reason, actor }) {
	const count = Math.abs(Math.trunc(Number(credits)));
	if (!count) return { error: "Top-up credits must be greater than 0" };
	const result = await appendLedgerEntry({
		accountId,
		type: "TOPUP",
		credits: count,
		currency,
		referenceType: referenceId ? "payment" : "admin",
		referenceId,
		idempotencyKey,
		reason: reason || "Prepaid credit top-up",
		actor,
		enforceBalance: false,
	});
	if (result.ok && !result.duplicate && actor && actor !== "system") {
		await recordAdminAudit({
			actor,
			action: "credits.topup",
			targetType: "account",
			targetId: String(accountId),
			after: { credits: count, currency: normalizeCurrency(currency), referenceId: referenceId ?? null },
			reason: reason || "Prepaid credit top-up",
		});
	}
	return result;
}

export async function adjustCredits({ accountId, credits, currency = DEFAULT_CURRENCY, reason, actor }) {
	const result = await appendLedgerEntry({
		accountId,
		type: "ADJUSTMENT",
		credits,
		currency,
		referenceType: "admin",
		reason,
		actor,
		enforceBalance: true,
	});
	if (result.ok && actor && actor !== "system") {
		await recordAdminAudit({
			actor,
			action: "credits.adjust",
			targetType: "account",
			targetId: String(accountId),
			after: { credits: Math.trunc(Number(credits)), currency: normalizeCurrency(currency) },
			reason,
		});
	}
	return result;
}

export async function refundCredits({ accountId, credits, currency = DEFAULT_CURRENCY, reason, actor, idempotencyKey }) {
	const count = Math.abs(Math.trunc(Number(credits)));
	if (!count) return { error: "Refund credits must be greater than 0" };
	const result = await appendLedgerEntry({
		accountId,
		type: "REFUND",
		credits: -count,
		currency,
		referenceType: "refund",
		idempotencyKey,
		reason,
		actor,
		enforceBalance: true,
	});
	if (result.ok && !result.duplicate && actor && actor !== "system") {
		await recordAdminAudit({
			actor,
			action: "credits.refund",
			targetType: "account",
			targetId: String(accountId),
			after: { credits: -count, currency: normalizeCurrency(currency) },
			reason,
		});
	}
	return result;
}

// Reserves credits when a campaign is scheduled/launched.
export function holdCreditsForCampaign({ accountId, campaignId, recipientCount, currency = DEFAULT_CURRENCY, actor = "system" }) {
	const count = Math.abs(Math.trunc(Number(recipientCount) || 0));
	if (!count) return Promise.resolve({ ok: true, skipped: true });
	return appendLedgerEntry({
		accountId,
		type: "HOLD",
		credits: -count,
		currency,
		referenceType: "campaign",
		referenceId: String(campaignId),
		idempotencyKey: `hold:${campaignId}`,
		reason: `Reserved for campaign ${campaignId}`,
		actor,
		enforceBalance: true,
	});
}

// Settles a campaign's hold after sending completes: releases the full hold to zero, then writes USAGE only for accepted sends.
// Net balance change equals exactly -sentCount (failed sends cost 0 credits), and heldCredits returns cleanly to 0.
export async function settleCampaignCredits({ accountId, campaignId, sentCount, currency = DEFAULT_CURRENCY, actor = "system" }) {
	await connectDb();
	const hold = await CreditLedger.findOne({ accountId, referenceType: "campaign", referenceId: String(campaignId), type: "HOLD" }).lean();
	if (!hold) return { ok: true, skipped: true };
	const heldCredits = Math.abs(hold.credits);
	const holdCurrency = hold.currency ?? currency;
	const settlement = calculateHoldSettlement({ heldCredits, sentCount, currency: holdCurrency });

	await appendLedgerEntry({
		accountId,
		type: "RELEASE",
		credits: heldCredits,
		currency: holdCurrency,
		referenceType: "campaign",
		referenceId: String(campaignId),
		idempotencyKey: `release:${campaignId}`,
		reason: `Released hold for campaign ${campaignId}`,
		actor,
		enforceBalance: false,
	});
	if (settlement.usageCredits > 0) {
		await appendLedgerEntry({
			accountId,
			type: "USAGE",
			credits: -settlement.usageCredits,
			currency: holdCurrency,
			referenceType: "campaign",
			referenceId: String(campaignId),
			idempotencyKey: `usage:${campaignId}`,
			reason: `${settlement.usageCredits.toLocaleString()} accepted sends for campaign ${campaignId}`,
			actor,
			enforceBalance: false,
		});
	}
	return { ok: true, ...settlement };
}

export async function listCreditBalancesForAdmin({ limit = 50 } = {}) {
	await connectDb();
	const rows = await CreditLedger.aggregate([
		{
			$group: {
				_id: "$accountId",
				balanceCredits: { $sum: "$credits" },
				balanceMinor: { $sum: "$amountMinor" },
				currency: { $last: "$currency" },
				entries: { $sum: 1 },
				lastAt: { $max: "$createdAt" },
			},
		},
		{ $sort: { lastAt: -1 } },
		{ $limit: limit },
	]);
	return rows.map((row) => ({
		accountId: String(row._id),
		balanceCredits: row.balanceCredits,
		balanceMinor: row.balanceMinor,
		currency: row.currency ?? DEFAULT_CURRENCY,
		formattedBalance: formatMinorUnits(row.balanceMinor, row.currency ?? DEFAULT_CURRENCY),
		entries: row.entries,
		lastAt: row.lastAt,
		isLowBalance: row.balanceCredits <= LOW_BALANCE_CREDITS,
	}));
}
