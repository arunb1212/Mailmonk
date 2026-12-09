import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { as, catchNotFound, signIn, startTestApp } from "./helpers/app.mjs";

let app;
let m;
let admin;
let customer;

before(async () => {
	app = await startTestApp({
		MAILCHEAP_CLOUD: "",
		ADMIN_EMAILS: "ops@example.com",
		ALLOWED_EMAILS: "user@example.com",
		EMAIL_FROM: "MailMonk <login@mail.example.com>",
	});
	m = {
		NextRequest: (await import("next/server")).NextRequest,
		proxy: (await import("../proxy.js")).proxy,
		pricingRates: await import("../lib/pricing-rates.js"),
		appealRoute: await import("../app/api/appeal/route.js"),
		actions: await import("../app/admin/actions.js"),
		AppealRequest: (await import("../models/AppealRequest.js")).default,
		AdminAuditLog: (await import("../models/AdminAuditLog.js")).default,
	};
	admin = await signIn("ops@example.com");
	customer = await signIn("user@example.com");
});

after(() => app?.stop());

function visit(path) {
	return m.proxy(new m.NextRequest(new URL(path, "http://localhost:3000"), { headers: { host: "localhost:3000" } }));
}

test("pricing calculator computes INR and USD estimates from one config source", () => {
	const inr = m.pricingRates.calculateEmailCost(50_000, "INR");
	assert.equal(inr.currency, "INR");
	assert.equal(inr.monthlyEmails, 50_000);
	assert.equal(inr.total, 50 * m.pricingRates.CURRENCIES.INR.pricePer1000);
	assert.ok(inr.formattedTotal.startsWith("₹"));

	const usd = m.pricingRates.calculateEmailCost(100_000, "USD");
	assert.equal(usd.currency, "USD");
	assert.equal(usd.total, 100 * m.pricingRates.CURRENCIES.USD.pricePer1000);
	assert.ok(usd.formattedTotal.startsWith("$"));

	// Clamps out-of-range inputs safely
	assert.equal(m.pricingRates.calculateEmailCost(0, "INR").monthlyEmails, m.pricingRates.MIN_CALCULATOR_EMAILS);
	assert.equal(m.pricingRates.calculateEmailCost(99_999_999, "INR").monthlyEmails, m.pricingRates.MAX_CALCULATOR_EMAILS);
});

test("public /pricing, /terms, /privacy, /aup, /appeal and /api/appeal are accessible without a session", async () => {
	for (const path of ["/pricing", "/terms", "/privacy", "/aup", "/appeal", "/api/appeal"]) {
		const res = await visit(path);
		assert.equal(res.headers.get("x-middleware-next"), "1", path);
	}
});

test("POST /api/appeal creates human review cases without login and admin actions audit-log decisions", async () => {
	const invalid = await m.appealRoute.POST(
		new Request("http://localhost:3000/api/appeal", {
			method: "POST",
			headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.31" },
			body: JSON.stringify({ email: "owner@example.com", summary: "too short" }),
		})
	);
	assert.equal(invalid.status, 400);

	// Honeypot skips storing
	const bot = await m.appealRoute.POST(
		new Request("http://localhost:3000/api/appeal", {
			method: "POST",
			headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.32" },
			body: JSON.stringify({ email: "bot@example.com", summary: "Automated spam text that should not save", website: "http://bot.test" }),
		})
	);
	assert.equal(bot.status, 200);
	assert.equal(await m.AppealRequest.countDocuments({ email: "bot@example.com" }), 0);

	const okRes = await m.appealRoute.POST(
		new Request("http://localhost:3000/api/appeal", {
			method: "POST",
			headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.33" },
			body: JSON.stringify({
				email: "PausedOwner@Example.com",
				accountId: String(customer.accountId),
				summary: "We removed stale imported contacts from 2021 and confirmed double opt-in on all forms.",
			}),
		})
	);
	assert.equal(okRes.status, 201);
	const created = await okRes.json();
	assert.ok(created.appealId);

	// Non-admin gets 404
	assert.equal(await as(customer, () => catchNotFound(m.actions.updateAppealAction(created.appealId, "resolved"))), true);

	// Admin resolves & writes audit log
	const resolved = await as(admin, () => m.actions.updateAppealAction(created.appealId, "resolved"));
	assert.equal(resolved.ok, true);
	const saved = await m.AppealRequest.findById(created.appealId).lean();
	assert.equal(saved.status, "resolved");
	assert.equal(saved.reviewedBy, "ops@example.com");

	const audit = await m.AdminAuditLog.findOne({ targetId: created.appealId, action: "appeal.resolved" }).lean();
	assert.ok(audit);
	assert.equal(audit.actor, "ops@example.com");
});
