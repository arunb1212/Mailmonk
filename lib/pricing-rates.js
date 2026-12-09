// Single source of truth for MailMonk usage-based pricing calculations (C3).
// Rates per 1,000 accepted sends; unsubscribed or suppressed contacts are never billed.

function readPositiveNumber(value, fallback) {
	const num = Number(value);
	return Number.isFinite(num) && num > 0 ? num : fallback;
}

export const CURRENCIES = {
	INR: {
		code: "INR",
		symbol: "₹",
		label: "India (INR)",
		pricePer1000: readPositiveNumber(process.env.NEXT_PUBLIC_PRICE_PER_1000_INR, 40),
		locale: "en-IN",
		minimumFractionDigits: 0,
		maximumFractionDigits: 0,
	},
	USD: {
		code: "USD",
		symbol: "$",
		label: "Global (USD)",
		pricePer1000: readPositiveNumber(process.env.NEXT_PUBLIC_PRICE_PER_1000_USD, 0.5),
		locale: "en-US",
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	},
};

export const VOLUME_PRESETS = [5_000, 25_000, 50_000, 100_000, 250_000, 500_000, 1_000_000];
export const MIN_CALCULATOR_EMAILS = 1_000;
export const MAX_CALCULATOR_EMAILS = 1_000_000;
export const CALCULATOR_STEP = 1_000;

export function calculateEmailCost(monthlyEmails, currencyCode = "INR") {
	const config = CURRENCIES[currencyCode] ?? CURRENCIES.INR;
	const clamped = Math.min(Math.max(Number(monthlyEmails) || MIN_CALCULATOR_EMAILS, MIN_CALCULATOR_EMAILS), MAX_CALCULATOR_EMAILS);
	const thousands = clamped / 1000;
	const total = thousands * config.pricePer1000;
	return {
		monthlyEmails: clamped,
		currency: config.code,
		symbol: config.symbol,
		pricePer1000: config.pricePer1000,
		total,
		formattedTotal: formatMoney(total, config),
		formattedRate: formatMoney(config.pricePer1000, config),
	};
}

function formatMoney(amount, config) {
	return `${config.symbol}${amount.toLocaleString(config.locale, {
		minimumFractionDigits: config.minimumFractionDigits,
		maximumFractionDigits: config.maximumFractionDigits,
	})}`;
}
