import { CURRENCIES } from "./pricing-rates.js";

// Pure integer-math rules for MailMonk's prepaid credit & usage ledger (C4).
// All monetary figures use minor units (paise for INR, cents for USD) to avoid float rounding bugs.
// 1 credit = 1 accepted email send. Unsubscribed, suppressed, and failed sends cost 0 credits.

export const LEDGER_TYPES = ["TOPUP", "HOLD", "USAGE", "RELEASE", "REFUND", "ADJUSTMENT", "EXPIRY"];
export const SUPPORTED_CURRENCIES = ["INR", "USD"];
export const DEFAULT_CURRENCY = "INR";
export const LOW_BALANCE_CREDITS = 1_000;

export function getCurrencyConfig(currencyCode = DEFAULT_CURRENCY) {
	return CURRENCIES[currencyCode] ?? CURRENCIES[DEFAULT_CURRENCY];
}

// Converts an email/credit count into integer minor units (paise or cents) using lib/pricing-rates.js.
export function creditsToMinorUnits(credits, currencyCode = DEFAULT_CURRENCY) {
	const count = Math.trunc(Number(credits) || 0);
	if (count === 0) return 0;
	const config = getCurrencyConfig(currencyCode);
	const sign = count < 0 ? -1 : 1;
	const absMinor = Math.round((Math.abs(count) / 1000) * config.pricePer1000 * 100);
	return sign * absMinor;
}

export function formatMinorUnits(amountMinor, currencyCode = DEFAULT_CURRENCY) {
	const config = getCurrencyConfig(currencyCode);
	const value = (Number(amountMinor) || 0) / 100;
	const absFormatted = Math.abs(value).toLocaleString(config.locale, {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	});
	return `${value < 0 ? "-" : ""}${config.symbol}${absFormatted}`;
}

// Pre-send estimate shown to the user before launching or scheduling a campaign.
export function estimateCampaignCost({ emailCount, skippedSuppressed = 0, currency = DEFAULT_CURRENCY }) {
	const emails = Math.max(0, Math.trunc(Number(emailCount) || 0));
	const skipped = Math.max(0, Math.trunc(Number(skippedSuppressed) || 0));
	const config = getCurrencyConfig(currency);
	const amountMinor = creditsToMinorUnits(emails, config.code);
	return {
		emails,
		skippedSuppressed: skipped,
		credits: emails,
		currency: config.code,
		amountMinor,
		pricePer1000: config.pricePer1000,
		formattedAmount: formatMinorUnits(amountMinor, config.code),
		formattedRate: `${config.symbol}${config.pricePer1000.toLocaleString(config.locale, {
			minimumFractionDigits: config.minimumFractionDigits,
			maximumFractionDigits: config.maximumFractionDigits,
		})}/1k`,
	};
}

// Aggregates an array of append-only ledger entries into balances and totals.
export function summarizeLedger(entries = [], { currency = DEFAULT_CURRENCY, lowBalanceCredits = LOW_BALANCE_CREDITS } = {}) {
	let balanceCredits = 0;
	let balanceMinor = 0;
	let heldNetCredits = 0;
	let totalTopupCredits = 0;
	let totalUsageCredits = 0;
	let totalRefundCredits = 0;

	for (const entry of entries) {
		const credits = Math.trunc(Number(entry.credits) || 0);
		const minor = Math.trunc(Number(entry.amountMinor) || 0);
		balanceCredits += credits;
		balanceMinor += minor;

		switch (entry.type) {
			case "TOPUP":
				if (credits > 0) totalTopupCredits += credits;
				break;
			case "HOLD":
				heldNetCredits += Math.abs(credits);
				break;
			case "RELEASE":
				heldNetCredits -= Math.abs(credits);
				break;
			case "USAGE":
				// USAGE replaces the reserved hold on settlement; track actual accepted sends separately.
				totalUsageCredits += Math.abs(credits);
				break;
			case "REFUND":
				totalRefundCredits += Math.abs(credits);
				break;
			default:
				break;
		}
	}

	const heldCredits = Math.max(0, heldNetCredits);
	const availableCredits = balanceCredits;
	const availableMinor = balanceMinor;

	return {
		currency: getCurrencyConfig(currency).code,
		balanceCredits,
		balanceMinor,
		heldCredits,
		availableCredits,
		availableMinor,
		totalTopupCredits,
		totalUsageCredits,
		totalRefundCredits,
		formattedBalance: formatMinorUnits(availableMinor, currency),
		isLowBalance: availableCredits <= lowBalanceCredits,
		isExhausted: availableCredits <= 0,
	};
}

// Given a reserved hold and the actual number of provider-accepted sends, compute final USAGE and RELEASE.
// Failed sends are never charged.
export function calculateHoldSettlement({ heldCredits, sentCount, currency = DEFAULT_CURRENCY }) {
	const held = Math.max(0, Math.trunc(Number(heldCredits) || 0));
	const sent = Math.max(0, Math.trunc(Number(sentCount) || 0));
	const usageCredits = Math.min(held, sent);
	const releaseCredits = Math.max(0, held - usageCredits);
	return {
		usageCredits,
		releaseCredits,
		usageMinor: creditsToMinorUnits(usageCredits, currency),
		releaseMinor: creditsToMinorUnits(releaseCredits, currency),
		overageCredits: Math.max(0, sent - held),
	};
}
