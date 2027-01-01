import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import CardCancelAndRefund from "../components/CardCancelAndRefund.jsx";
import { verifyCaptchaToken } from "../lib/captcha.js";
import { buildRenewalReminderEmail, calculateProratedRefund } from "../lib/refund-rules.js";
import { canSendUnderDailyCap, getDailySendCapForAccount } from "../lib/signup-caps.js";
import Account from "../models/Account.js";
import RefundRequest from "../models/RefundRequest.js";

describe("One-click cancel & pro-rated refunds (C10)", () => {
	test("calculates exact pro-rated refunds in integer minor units with optional fee deduction", () => {
		const full = calculateProratedRefund({ unusedCredits: 2500, currency: "INR" });
		assert.equal(full.grossMinor, 10000);
		assert.equal(full.feeMinor, 0);
		assert.equal(full.netMinor, 10000);
		assert.equal(full.formattedNet, "₹100.00");

		const withFee = calculateProratedRefund({ unusedCredits: 2500, currency: "INR", feeDeductionPercent: 2.36 });
		assert.equal(withFee.feeMinor, 236);
		assert.equal(withFee.netMinor, 9764);
		assert.equal(withFee.formattedNet, "₹97.64");
	});

	test("builds pre-charge renewal reminder email with escaped HTML and billing link", () => {
		const email = buildRenewalReminderEmail({
			appName: "MailMonk",
			renewAt: "2027-01-15T00:00:00Z",
			amountFormatted: "₹400.00",
			billingUrl: "https://trymailmonk.com/billing",
		});
		assert.match(email.subject, /2027-01-15/);
		assert.match(email.text, /₹400\.00/);
		assert.match(email.text, /no retention maze/i);
		assert.match(email.html, /https:\/\/trymailmonk\.com\/billing/);
	});

	test("RefundRequest schema has valid status enum", () => {
		assert.deepEqual(RefundRequest.schema.path("status").enumValues, ["pending", "approved", "rejected"]);
	});

	test("CardCancelAndRefund renders one-click cancel and refund estimate", () => {
		const html = renderToStaticMarkup(
			createElement(CardCancelAndRefund, {
				account: { plan: "starter", subscriptionStatus: "active", cancelAt: null },
				availableCredits: 5000,
				currency: "INR",
				requests: [],
			})
		);
		assert.match(html, /Cancel renewal in one click/);
		assert.match(html, /₹200\.00/);
	});
});

describe("Public signup abuse gates (C15)", () => {
	test("Account schema includes abuseReview state defaulting to approved", () => {
		const path = Account.schema.path("abuseReview.status");
		assert.deepEqual(path.enumValues, ["approved", "pending_review", "flagged"]);
		assert.equal(path.defaultValue, "approved");
	});

	test("verifyCaptchaToken skips when secret is unset and verifies via Turnstile when set", async () => {
		const skipped = await verifyCaptchaToken({ token: "", env: {} });
		assert.deepEqual(skipped, { ok: true, skipped: true });

		const missing = await verifyCaptchaToken({ token: "", env: { TURNSTILE_SECRET_KEY: "sec" } });
		assert.equal(missing.ok, false);

		const pass = await verifyCaptchaToken({
			token: "good-token",
			ip: "1.2.3.4",
			env: { TURNSTILE_SECRET_KEY: "sec" },
			fetchImpl: async () => new Response(JSON.stringify({ success: true }), { status: 200 }),
		});
		assert.deepEqual(pass, { ok: true, skipped: false });

		const fail = await verifyCaptchaToken({
			token: "bad-token",
			env: { TURNSTILE_SECRET_KEY: "sec" },
			fetchImpl: async () => new Response(JSON.stringify({ success: false }), { status: 200 }),
		});
		assert.equal(fail.ok, false);
	});

	test("enforces new-workspace daily send ramp (200 -> 500 -> 2k -> 5k -> 15k -> graduated)", () => {
		const dayMs = 24 * 60 * 60 * 1000;
		const createdAt = new Date("2026-12-01T00:00:00Z");

		assert.equal(getDailySendCapForAccount({ createdAt, now: createdAt.getTime() + 1 * dayMs }).dailyLimit, 200);
		assert.equal(getDailySendCapForAccount({ createdAt, now: createdAt.getTime() + 4 * dayMs }).dailyLimit, 500);
		assert.equal(getDailySendCapForAccount({ createdAt, now: createdAt.getTime() + 10 * dayMs }).dailyLimit, 2000);
		assert.equal(getDailySendCapForAccount({ createdAt, now: createdAt.getTime() + 16 * dayMs }).dailyLimit, 5000);
		assert.equal(getDailySendCapForAccount({ createdAt, now: createdAt.getTime() + 24 * dayMs }).dailyLimit, 15000);
		assert.equal(getDailySendCapForAccount({ createdAt, now: createdAt.getTime() + 35 * dayMs }).dailyLimit, null);

		assert.equal(getDailySendCapForAccount({ createdAt, abuseStatus: "pending_review" }).dailyLimit, 50);
		assert.equal(getDailySendCapForAccount({ createdAt, abuseStatus: "flagged" }).dailyLimit, 0);

		const blocked = canSendUnderDailyCap({ sentToday: 180, wanted: 50, createdAt, now: createdAt.getTime() + 1 * dayMs });
		assert.equal(blocked.ok, false);
		assert.equal(blocked.remaining, 20);
	});
});
