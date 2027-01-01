import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import { Webhook } from "standardwebhooks";
import { as, catchRedirect, mockDodo, platformEmails, signIn, startTestApp, withEnv } from "./helpers/app.mjs";

const DODO_WEBHOOK_KEY = "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw";
const DAY_MS = 24 * 60 * 60 * 1000;
const DODO_PRODUCTS = {
	starter_month: "pdt_starter_m",
	starter_year: "pdt_starter_y",
	growth_month: "pdt_growth_m",
	growth_year: "pdt_growth_y",
};

let app;
let m;
let calls;
let subscriptions;
let sessions;
let payments;
let failNextUpdate = false;

function dodoSub({
	id,
	accountId,
	customerId = `cus_${id}`,
	email = "customer@example.com",
	productId = "pdt_starter_m",
	status = "active",
	start = new Date("2026-12-01T00:00:00Z").toISOString(),
	end = new Date("2027-01-01T00:00:00Z").toISOString(),
	interval = "Month",
	...rest
}) {
	return {
		subscription_id: id,
		product_id: productId,
		status,
		customer: { customer_id: customerId, email, name: "Test Owner" },
		metadata: accountId ? { accountId: String(accountId) } : {},
		previous_billing_date: start,
		next_billing_date: end,
		created_at: start,
		cancel_at_next_billing_date: false,
		cancelled_at: null,
		payment_frequency_count: 1,
		payment_frequency_interval: interval,
		subscription_period_count: 1,
		subscription_period_interval: interval,
		quantity: 1,
		recurring_pre_tax_amount: 1900,
		currency: "USD",
		billing: { country: "US" },
		addons: [],
		meters: [],
		credit_entitlement_cart: [],
		meter_credit_entitlement_cart: [],
		has_payment_method: true,
		on_demand: false,
		tax_inclusive: false,
		trial_period_days: 0,
		billing_mode: "normal",
		brand_id: "br_test",
		...rest,
	};
}

function dodoApi({ method, path, body }) {
	calls.push({ method, path, body });
	if (method === "POST" && path === "/checkouts") {
		return {
			session_id: "cks_dodo_1",
			checkout_url: "https://test.checkout.dodopayments.com/session/cks_dodo_1",
		};
	}
	if (method === "GET" && path.startsWith("/checkouts/")) {
		const id = path.split("/").at(-1);
		return sessions.get(id) ?? { status: 404, error: "Checkout session not found" };
	}
	if (method === "GET" && path.startsWith("/payments/")) {
		const id = path.split("/").at(-1);
		return payments.get(id) ?? { status: 404, error: "Payment not found" };
	}
	if (method === "GET" && path.startsWith("/subscriptions/")) {
		const id = path.split("/").at(-1);
		return subscriptions.get(id) ?? { status: 404, error: "No such subscription" };
	}
	if (method === "PATCH" && path.startsWith("/subscriptions/")) {
		if (failNextUpdate) {
			failNextUpdate = false;
			return { status: 400, error: "Dodo Payments is unavailable" };
		}
		const id = path.split("/").at(-1);
		const current = subscriptions.get(id);
		if (!current) return { status: 404, error: "No such subscription" };
		const next = { ...current, ...body };
		if (body?.status === "cancelled") next.cancelled_at = new Date().toISOString();
		subscriptions.set(id, next);
		return next;
	}
	if (method === "POST" && /^\/subscriptions\/[^/]+\/change-plan$/.test(path)) {
		const id = path.split("/")[2];
		const current = subscriptions.get(id);
		if (!current) return { status: 404, error: "No such subscription" };
		const updated = {
			...current,
			product_id: body.product_id,
			payment_frequency_interval: body.product_id.endsWith("_y") ? "Year" : "Month",
		};
		subscriptions.set(id, updated);
		return updated;
	}
	if (method === "POST" && /^\/customers\/[^/]+\/customer-portal\/session$/.test(path)) {
		return { link: "https://customer.dodopayments.com/portal/sess_1" };
	}
	return { status: 404, error: `No Dodo mock for ${method} ${path}` };
}

let webhookSeq = 0;
async function deliverDodo(type, data, { key = DODO_WEBHOOK_KEY } = {}) {
	const payload = JSON.stringify({
		business_id: "bus_test",
		type,
		timestamp: new Date().toISOString(),
		data,
	});
	const wh = new Webhook(key);
	const msgId = `msg_${++webhookSeq}`;
	const now = new Date();
	const signature = wh.sign(msgId, now, payload);
	const response = await m.dodoWebhook.POST(
		new Request("http://localhost:3000/api/webhooks/dodo", {
			method: "POST",
			headers: {
				"webhook-id": msgId,
				"webhook-signature": signature,
				"webhook-timestamp": String(Math.floor(now.getTime() / 1000)),
			},
			body: payload,
		})
	);
	return { status: response.status, body: await response.json() };
}

before(async () => {
	app = await startTestApp({
		PAYMENT_PROVIDER: "dodo",
		DODO_PAYMENTS_API_KEY: "dodo_test_key",
		DODO_PAYMENTS_WEBHOOK_KEY: DODO_WEBHOOK_KEY,
		DODO_PAYMENTS_ENVIRONMENT: "test_mode",
		DODO_PRODUCTS: JSON.stringify(DODO_PRODUCTS),
		STRIPE_SECRET_KEY: "",
		STRIPE_WEBHOOK_SECRET: "",
	});
	m = {
		Account: (await import("../models/Account.js")).default,
		dashboard: await import("../lib/actions/dashboard.js"),
		billing: await import("../app/(account)/billing/actions.js"),
		returnRoute: await import("../app/(account)/billing/return/route.js"),
		dodo: await import("../lib/dodo.js"),
		dodoWebhook: await import("../app/api/webhooks/dodo/route.js"),
		blocks: await import("../lib/account-blocks.js"),
		pause: await import("../lib/billing-pause.js"),
	};
});

beforeEach(() => {
	calls = [];
	subscriptions = new Map();
	sessions = new Map();
	payments = new Map();
	failNextUpdate = false;
	mockDodo(dodoApi);
});

after(() => app?.stop());

describe("Dodo Payments integration", () => {
	test("maps configured products, creates checkout session, and syncs on return while blocking foreign IDs", async () => {
		assert.deepEqual(
			(await m.dodo.findDodoPlansOnSale()).map(({ id }) => id),
			["starter", "growth"]
		);
		assert.equal(m.dodo.findDodoProductId("starter", "month"), "pdt_starter_m");
		assert.deepEqual(m.dodo.parseDodoProductId("pdt_growth_y"), { plan: "growth", interval: "year" });

		const user = await signIn("owner@example.com");
		const stranger = await signIn("stranger@example.com");

		const checkoutForm = new FormData();
		checkoutForm.set("plan", "starter");
		checkoutForm.set("interval", "month");
		const checkoutUrl = await as(user, () => catchRedirect(m.billing.choosePlan(checkoutForm)));
		assert.equal(checkoutUrl, "https://test.checkout.dodopayments.com/session/cks_dodo_1");
		const createCall = calls.findLast(({ path }) => path === "/checkouts");
		assert.equal(createCall.body.product_cart[0].product_id, "pdt_starter_m");
		assert.equal(createCall.body.metadata.accountId, String(user.accountId));
		assert.equal(createCall.body.return_url, "http://localhost:3000/billing/return");

		// Unconfigured plan fails cleanly without calling Dodo
		const missingForm = new FormData();
		missingForm.set("plan", "ultra");
		missingForm.set("interval", "month");
		const missingRedirect = await as(user, () => catchRedirect(m.billing.choosePlan(missingForm)));
		assert.equal(missingRedirect, "/billing");

		// Stranger cannot hijack user's subscription via return URL
		const sub = dodoSub({ id: "sub_dodo_1", accountId: user.accountId, productId: "pdt_starter_m" });
		subscriptions.set("sub_dodo_1", sub);
		const strangerReturn = await as(stranger, () =>
			catchRedirect(m.returnRoute.GET(new Request("http://localhost:3000/billing/return?subscription_id=sub_dodo_1")))
		);
		assert.equal(strangerReturn, "/billing?checkout=pending");
		assert.equal((await m.Account.findById(stranger.accountId).lean()).subscriptionStatus, undefined);

		// Owner return via session_id resolves payment -> subscription and activates plan
		sessions.set("cks_dodo_1", { id: "cks_dodo_1", payment_id: "pay_dodo_1", payment_status: "succeeded" });
		payments.set("pay_dodo_1", { payment_id: "pay_dodo_1", subscription_ids: ["sub_dodo_1"], metadata: { accountId: user.accountId } });
		const ownerReturn = await as(user, () =>
			catchRedirect(m.returnRoute.GET(new Request("http://localhost:3000/billing/return?session_id=cks_dodo_1")))
		);
		assert.equal(ownerReturn, "/");
		const active = await m.Account.findById(user.accountId).lean();
		assert.equal(active.billingProvider, "dodo");
		assert.equal(active.dodoCustomerId, "cus_sub_dodo_1");
		assert.equal(active.dodoSubscriptionId, "sub_dodo_1");
		assert.equal(active.plan, "starter");
		assert.equal(active.subscriptionStatus, "active");
	});

	test("verifies Standard Webhooks signatures, syncs renewals/on_hold/cancelled, and handles failures", async () => {
		const user = await signIn("webhook@example.com");
		const badSig = await m.dodoWebhook.POST(
			new Request("http://localhost:3000/api/webhooks/dodo", {
				method: "POST",
				headers: { "webhook-id": "msg_bad", "webhook-signature": "v1,invalid", "webhook-timestamp": "1700000000" },
				body: JSON.stringify({ type: "subscription.active", data: { subscription_id: "sub_missing" } }),
			})
		);
		assert.equal(badSig.status, 400);

		const start = new Date("2026-12-01T00:00:00Z");
		const end = new Date("2027-01-01T00:00:00Z");
		const sub = dodoSub({
			id: "sub_wh_1",
			accountId: user.accountId,
			productId: "pdt_starter_m",
			start: start.toISOString(),
			end: end.toISOString(),
		});
		subscriptions.set("sub_wh_1", sub);

		const activeRes = await deliverDodo("subscription.active", sub);
		assert.equal(activeRes.status, 200);
		assert.equal(activeRes.body.status, "active");
		await m.Account.updateOne({ _id: user.accountId }, { $set: { "usage.emailsSent": 42 } });

		// Renewal advances cycle and resets emailsSent
		const nextEnd = new Date("2027-02-01T00:00:00Z");
		const renewed = dodoSub({
			id: "sub_wh_1",
			accountId: user.accountId,
			productId: "pdt_starter_m",
			start: end.toISOString(),
			end: nextEnd.toISOString(),
		});
		subscriptions.set("sub_wh_1", renewed);
		assert.equal((await deliverDodo("subscription.renewed", renewed)).status, 200);
		assert.equal((await m.Account.findById(user.accountId).lean()).usage.emailsSent, 0);

		// on_hold maps to past_due (retains paid access while prompting payment update)
		const onHold = { ...renewed, status: "on_hold" };
		subscriptions.set("sub_wh_1", onHold);
		const holdRes = await deliverDodo("subscription.on_hold", onHold);
		assert.equal(holdRes.body.status, "past_due");
		assert.equal((await m.Account.findById(user.accountId).lean()).subscriptionStatus, "past_due");

		// Missing subscription on webhook triggers 500 + admin alert
		const emailsBefore = platformEmails.length;
		const errRes = await deliverDodo("subscription.active", dodoSub({ id: "sub_gone", accountId: user.accountId }));
		assert.equal(errRes.status, 500);
		assert.ok(platformEmails.slice(emailsBefore).some((mail) => mail.subject.includes("Dodo Payments event not handled")));

		// cancelled turns access off
		const cancelled = { ...renewed, status: "cancelled", cancelled_at: new Date().toISOString() };
		subscriptions.set("sub_wh_1", cancelled);
		assert.equal((await deliverDodo("subscription.cancelled", cancelled)).body.status, "canceled");

		// Self-host mode returns 404
		await withEnv({ MAILCHEAP_CLOUD: "" }, async () => {
			const offRes = await deliverDodo("subscription.active", renewed);
			assert.equal(offRes.status, 404);
		});
	});

	test("upgrades plan via changePlan, opens customer portal, and pauses/resumes/ends blocked billing", async () => {
		const user = await signIn("portal@example.com");
		const sub = dodoSub({ id: "sub_portal_1", accountId: user.accountId, productId: "pdt_starter_m" });
		subscriptions.set("sub_portal_1", sub);
		assert.equal((await deliverDodo("subscription.active", sub)).status, 200);

		// Open Customer Portal
		const portalUrl = await as(user, () => catchRedirect(m.billing.openBillingPortal()));
		assert.equal(portalUrl, "https://customer.dodopayments.com/portal/sess_1");

		// Upgrade active plan directly via changePlan API
		const upgradeForm = new FormData();
		upgradeForm.set("plan", "growth");
		upgradeForm.set("interval", "year");
		const upgradeRedirect = await as(user, () => catchRedirect(m.billing.choosePlan(upgradeForm)));
		assert.equal(upgradeRedirect, "/billing?updated=1");
		const upgraded = await m.Account.findById(user.accountId).lean();
		assert.equal(upgraded.plan, "growth");
		assert.equal(upgraded.interval, "year");

		// Blocking pauses billing cleanly while keeping plan status active
		const { output: planDetails } = await as(user, () => m.dashboard.runAccountAction("get_billing", {}));
		assert.equal(planDetails.plan.id, "growth");
		await m.blocks.blockAccount(user.accountId, { reason: "Abuse check", by: "admin" });
		const blocked = await m.Account.findById(user.accountId).lean();
		assert.equal(blocked.status, "paused");
		assert.ok(blocked.billingPausedAt);
		assert.equal(subscriptions.get("sub_portal_1").status, "paused");

		// Unblocking resumes Dodo subscription back to active
		await m.blocks.unblockAccount(user.accountId);
		const unblocked = await m.Account.findById(user.accountId).lean();
		assert.equal(unblocked.status, "active");
		assert.equal(unblocked.billingPausedAt, undefined);
		assert.equal(subscriptions.get("sub_portal_1").status, "active");

		// Failure during pause sends admin alert without throwing
		failNextUpdate = true;
		const emailsBeforePauseFail = platformEmails.length;
		await m.blocks.blockAccount(user.accountId, { reason: "Pause failure check", by: "admin" });
		assert.ok(platformEmails.slice(emailsBeforePauseFail).some((mail) => mail.subject.includes("Blocked account still billed")));
		await m.blocks.unblockAccount(user.accountId);

		// Blocked for 30+ days ends plan in Dodo via reconcileBillingPauses
		await m.blocks.blockAccount(user.accountId, { reason: "Still blocked", by: "admin" });
		await m.Account.updateOne(
			{ _id: user.accountId },
			{ $set: { billingPausedAt: new Date(Date.now() - 31 * DAY_MS) } }
		);
		const reconciled = await m.pause.reconcileBillingPauses();
		assert.equal(reconciled.ended, 1);
		assert.equal(subscriptions.get("sub_portal_1").status, "cancelled");
		const finalAccount = await m.Account.findById(user.accountId).lean();
		assert.equal(finalAccount.subscriptionStatus, "canceled");
		assert.equal(finalAccount.billingPausedAt, undefined);
	});
});
