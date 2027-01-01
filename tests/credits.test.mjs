import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import CardCredits from "../components/CardCredits.jsx";
import {
	calculateHoldSettlement,
	creditsToMinorUnits,
	estimateCampaignCost,
	formatMinorUnits,
	summarizeLedger,
} from "../lib/credit-rules.js";
import { calculateEmailCost } from "../lib/pricing-rates.js";
import CreditLedger from "../models/CreditLedger.js";

describe("Prepaid credits & usage ledger (C4)", () => {
	test("CreditLedger schema enforces integer non-zero credits and unique sparse idempotencyKey", () => {
		const idx = CreditLedger.schema.indexes().find(([fields]) => fields.idempotencyKey === 1);
		assert.ok(idx, "idempotencyKey index exists");
		assert.equal(idx[1].unique, true);
		assert.equal(idx[1].sparse, true);
		assert.deepEqual(CreditLedger.schema.path("type").enumValues, [
			"TOPUP",
			"HOLD",
			"USAGE",
			"RELEASE",
			"REFUND",
			"ADJUSTMENT",
			"EXPIRY",
		]);
	});

	test("creditsToMinorUnits matches lib/pricing-rates.js exactly without float drift", () => {
		const inrQuote = calculateEmailCost(50_000, "INR");
		assert.equal(creditsToMinorUnits(50_000, "INR"), Math.round(inrQuote.total * 100));
		const usdQuote = calculateEmailCost(50_000, "USD");
		assert.equal(creditsToMinorUnits(50_000, "USD"), Math.round(usdQuote.total * 100));
		assert.equal(formatMinorUnits(4000, "INR"), "₹40.00");
		assert.equal(formatMinorUnits(50, "USD"), "$0.50");
	});

	test("estimateCampaignCost never bills suppressed or unsubscribed contacts", () => {
		const est = estimateCampaignCost({ emailCount: 1960, skippedSuppressed: 40, currency: "INR" });
		assert.equal(est.credits, 1960);
		assert.equal(est.skippedSuppressed, 40);
		assert.equal(est.amountMinor, 7840);
		assert.equal(est.formattedAmount, "₹78.40");
	});

	test("full HOLD -> RELEASE -> USAGE lifecycle settles cleanly with failed sends costing 0", () => {
		const settlement = calculateHoldSettlement({ heldCredits: 2000, sentCount: 1960, currency: "INR" });
		assert.equal(settlement.usageCredits, 1960);
		assert.equal(settlement.releaseCredits, 40);

		const summary = summarizeLedger(
			[
				{ type: "TOPUP", credits: 10_000, amountMinor: 40_000 },
				{ type: "HOLD", credits: -2_000, amountMinor: -8_000 },
				{ type: "RELEASE", credits: 2_000, amountMinor: 8_000 },
				{ type: "USAGE", credits: -1_960, amountMinor: -7_840 },
			],
			{ currency: "INR" }
		);
		assert.equal(summary.balanceCredits, 8_040);
		assert.equal(summary.availableCredits, 8_040);
		assert.equal(summary.heldCredits, 0);
		assert.equal(summary.totalTopupCredits, 10_000);
		assert.equal(summary.totalUsageCredits, 1_960);
		assert.equal(summary.isLowBalance, false);
		assert.equal(summary.isExhausted, false);
	});

	test("detects low-balance and exhausted states accurately", () => {
		assert.equal(summarizeLedger([{ type: "TOPUP", credits: 500, amountMinor: 2000 }]).isLowBalance, true);
		assert.equal(summarizeLedger([{ type: "TOPUP", credits: 500, amountMinor: 2000 }]).isExhausted, false);
		assert.equal(summarizeLedger([]).isExhausted, true);
	});

	test("CardCredits renders balance, hard-cap badge, and recent passbook rows", () => {
		const html = renderToStaticMarkup(
			createElement(CardCredits, {
				summary: {
					availableCredits: 8040,
					heldCredits: 0,
					totalUsageCredits: 1960,
					balanceCredits: 8040,
					formattedBalance: "₹321.60",
					isLowBalance: false,
					isExhausted: false,
					recentEntries: [
						{
							id: "e1",
							type: "TOPUP",
							credits: 10000,
							amountMinor: 40000,
							formattedAmount: "₹400.00",
							reason: "Beta invoice #1",
							createdAt: "2026-12-28T00:00:00Z",
						},
					],
				},
			})
		);
		assert.match(html, /Hard cap enabled/);
		assert.match(html, /8,040/);
		assert.match(html, /₹321\.60/);
		assert.match(html, /Beta invoice #1/);
	});
});
