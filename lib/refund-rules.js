import { DEFAULT_CURRENCY, creditsToMinorUnits, formatMinorUnits } from "./credit-rules.js";

// Pure rules for pro-rated unused credit refunds and pre-charge reminder emails (C10).

export const REFUND_STATUSES = ["pending", "approved", "rejected"];
export const DEFAULT_FEE_DEDUCTION_PERCENT = 0;

export function calculateProratedRefund({
	unusedCredits,
	currency = DEFAULT_CURRENCY,
	feeDeductionPercent = DEFAULT_FEE_DEDUCTION_PERCENT,
}) {
	const credits = Math.max(0, Math.trunc(Number(unusedCredits) || 0));
	const safeFeePct = Math.min(Math.max(Number(feeDeductionPercent) || 0, 0), 25);
	const grossMinor = creditsToMinorUnits(credits, currency);
	const feeMinor = Math.round((grossMinor * safeFeePct) / 100);
	const netMinor = Math.max(0, grossMinor - feeMinor);
	return {
		credits,
		currency,
		grossMinor,
		feeDeductionPercent: safeFeePct,
		feeMinor,
		netMinor,
		formattedGross: formatMinorUnits(grossMinor, currency),
		formattedFee: formatMinorUnits(feeMinor, currency),
		formattedNet: formatMinorUnits(netMinor, currency),
	};
}

function escapeHtml(value) {
	return String(value ?? "")
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#39;");
}

// Pre-charge reminder email so customers are never surprised by an upcoming renewal.
export function buildRenewalReminderEmail({ appName = "MailMonk", renewAt, amountFormatted, billingUrl }) {
	const dateText = renewAt ? new Date(renewAt).toISOString().slice(0, 10) : "soon";
	const subject = `Upcoming ${appName} renewal on ${dateText}`;
	const text = [
		`Just a heads-up: your ${appName} plan is scheduled to renew on ${dateText} for ${amountFormatted}.`,
		"Want to pause or cancel? You can do it in one click with no retention maze:",
		billingUrl,
	].join("\n\n");
	const html = [
		`<div style="max-width:520px;margin:0 auto;padding:28px 24px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#0f172a;line-height:1.5">`,
		`<h1 style="margin:0 0 12px;font-size:18px">${escapeHtml(subject)}</h1>`,
		`<p style="margin:0 0 14px;font-size:14px;color:#334155">Your ${escapeHtml(appName)} plan is scheduled to renew on <strong>${escapeHtml(dateText)}</strong> for <strong>${escapeHtml(amountFormatted)}</strong>.</p>`,
		`<p style="margin:0 0 18px;font-size:13px;color:#475569">Paused accounts never resume automatically. You can cancel in one click anytime:</p>`,
		`<p style="margin:0"><a href="${escapeHtml(billingUrl)}" style="display:inline-block;padding:10px 18px;border-radius:999px;background:#0f172a;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600">Manage or cancel billing</a></p>`,
		`</div>`,
	].join("");
	return { subject, text, html };
}
