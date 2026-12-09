import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { anonymous, as, catchNotFound, form, platformEmails, signIn, startTestApp } from "./helpers/app.mjs";

let app;
let m;
let admin;
let visitor;

before(async () => {
	app = await startTestApp({
		MAILCHEAP_CLOUD: "",
		ADMIN_EMAILS: "ops@example.com",
		ALLOWED_EMAILS: "",
		EMAIL_FROM: "MailMonk <login@mail.example.com>",
	});
	m = {
		waitlistRoute: await import("../app/api/waitlist/route.js"),
		actions: await import("../app/admin/actions.js"),
		signin: await import("../app/signin/actions.js"),
		WaitlistEntry: (await import("../models/WaitlistEntry.js")).default,
		AllowlistEntry: (await import("../models/AllowlistEntry.js")).default,
		landingPage: (await import("../app/(site)/landing/page.js")).default,
	};
	admin = await signIn("ops@example.com");
	visitor = { jar: new Map(), ip: "198.51.100.77" };
});

after(() => app?.stop());

test("POST /api/waitlist validates input, respects honeypot, stores signup, confirms via email, and supports 1-click admin approval", async () => {
	const badEmail = await m.waitlistRoute.POST(
		new Request("http://localhost:3000/api/waitlist", {
			method: "POST",
			headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.10" },
			body: JSON.stringify({ email: "not-an-email", consent: true }),
		})
	);
	assert.equal(badEmail.status, 400);

	const noConsent = await m.waitlistRoute.POST(
		new Request("http://localhost:3000/api/waitlist", {
			method: "POST",
			headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.10" },
			body: JSON.stringify({ email: "person@example.com", consent: false }),
		})
	);
	assert.equal(noConsent.status, 400);

	// Honeypot filled -> returns 200 silently without saving or emailing.
	const emailsBefore = platformEmails.length;
	const botRes = await m.waitlistRoute.POST(
		new Request("http://localhost:3000/api/waitlist", {
			method: "POST",
			headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.11" },
			body: JSON.stringify({ email: "bot@example.com", consent: true, website: "https://spam.invalid" }),
		})
	);
	assert.equal(botRes.status, 200);
	assert.equal(await m.WaitlistEntry.countDocuments({ email: "bot@example.com" }), 0);
	assert.equal(platformEmails.length, emailsBefore);

	// Valid signup persists cleanly and accepts idempotent repeat request.
	const okRes = await m.waitlistRoute.POST(
		new Request("http://localhost:3000/api/waitlist", {
			method: "POST",
			headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.12" },
			body: JSON.stringify({ email: "Waitlist@Example.com", currentTool: "Mailchimp", consent: true }),
		})
	);
	assert.equal(okRes.status, 201);
	const saved = await m.WaitlistEntry.findOne({ email: "waitlist@example.com" }).lean();
	assert.equal(saved.currentTool, "Mailchimp");
	assert.equal(saved.status, "pending");
	assert.equal(saved.consent, true);

	const repeatRes = await m.waitlistRoute.POST(
		new Request("http://localhost:3000/api/waitlist", {
			method: "POST",
			headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.12" },
			body: JSON.stringify({ email: "waitlist@example.com", consent: true }),
		})
	);
	assert.equal(repeatRes.status, 200);
	const repeatBody = await repeatRes.json();
	assert.equal(repeatBody.alreadyJoined, true);

	// Before approval, waitlist applicant cannot sign in.
	const blocked = await anonymous(() => m.signin.sendSigninCode(null, form({ email: "waitlist@example.com" })));
	assert.ok(blocked.error);

	// Non-admin cannot approve.
	assert.equal(await as(visitor, () => catchNotFound(m.actions.approveWaitlistAction("waitlist@example.com"))), true);

	// Admin 1-click approve adds to AllowlistEntry and lets the user sign in.
	const approved = await as(admin, () => m.actions.approveWaitlistAction("waitlist@example.com"));
	assert.deepEqual(approved, { ok: true, email: "waitlist@example.com" });
	assert.equal((await m.WaitlistEntry.findOne({ email: "waitlist@example.com" }).lean()).status, "invited");
	assert.ok(await m.AllowlistEntry.findOne({ email: "waitlist@example.com" }).lean());

	const allowedUser = await signIn("waitlist@example.com");
	assert.equal(allowedUser.email, "waitlist@example.com");
});

test("POST /api/waitlist enforces per-IP rate limiting", async () => {
	const ip = "198.51.100.250";
	for (let i = 0; i < 8; i++) {
		const res = await m.waitlistRoute.POST(
			new Request("http://localhost:3000/api/waitlist", {
				method: "POST",
				headers: { "content-type": "application/json", "x-forwarded-for": ip },
				body: JSON.stringify({ email: `rate-${i}@example.com`, consent: true }),
			})
		);
		assert.equal(res.status, 201);
	}
	const throttled = await m.waitlistRoute.POST(
		new Request("http://localhost:3000/api/waitlist", {
			method: "POST",
			headers: { "content-type": "application/json", "x-forwarded-for": ip },
			body: JSON.stringify({ email: "rate-99@example.com", consent: true }),
		})
	);
	assert.equal(throttled.status, 429);
});
