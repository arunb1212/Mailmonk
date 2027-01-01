import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
	buildEnforcementEmail,
	canTransitionEnforcement,
	isExportWindowOpen,
} from "../lib/enforcement-rules.js";
import { MAX_EXPORT_LINK_MS, createExportToken, verifyExportToken } from "../lib/export-token.js";
import Account from "../models/Account.js";

describe("Fair-play enforcement rules (C7 + C8)", () => {
	test("Account schema includes enforcement subdocument with default active state", () => {
		const path = Account.schema.path("enforcement.state");
		assert.ok(path, "enforcement.state path exists");
		assert.deepEqual(path.enumValues, ["active", "warned", "paused", "suspended", "reinstated"]);
		assert.equal(path.defaultValue, "active");
	});

	test("enforces warn-first ladder unless immediate abuse exception is given", () => {
		assert.equal(canTransitionEnforcement("active", "warned").ok, true);
		assert.equal(canTransitionEnforcement("active", "paused").ok, false);
		assert.equal(canTransitionEnforcement("active", "paused", { immediate: true }).ok, false);
		assert.equal(canTransitionEnforcement("active", "paused", { immediate: true, immediateReason: "phishing" }).ok, true);
		assert.equal(canTransitionEnforcement("warned", "paused").ok, true);
		assert.equal(canTransitionEnforcement("paused", "suspended").ok, true);
		assert.equal(canTransitionEnforcement("suspended", "reinstated").ok, true);
		assert.equal(canTransitionEnforcement("active", "suspended").ok, false);
		assert.equal(canTransitionEnforcement("suspended", "paused").ok, false);
		assert.equal(canTransitionEnforcement("warned", "warned").ok, false);
	});

	test("checks export window stays open until exportUntil for suspended accounts", () => {
		const now = Date.parse("2026-12-28T12:00:00Z");
		assert.equal(isExportWindowOpen({ state: "active" }, now), true);
		assert.equal(isExportWindowOpen({ state: "paused" }, now), true);
		assert.equal(isExportWindowOpen({ state: "suspended", exportUntil: new Date(now + 10_000) }, now), true);
		assert.equal(isExportWindowOpen({ state: "suspended", exportUntil: new Date(now - 10_000) }, now), false);
	});

	test("builds plain-language enforcement email with escaped HTML, evidence, export, and appeal links", () => {
		const email = buildEnforcementEmail({
			appName: "MailMonk",
			state: "warned",
			reason: "Bounce rate hit 3.4%",
			evidence: "Campaign <script>alert(1)</script> had 34 hard bounces",
			fixSteps: "Remove invalid rows before next send.",
			deadlineAt: "2026-12-31T12:00:00Z",
			exportUrl: "https://trymailmonk.com/api/v1/contacts/export.csv?token=abc",
			appealUrl: "https://trymailmonk.com/appeal?accountId=123",
		});
		assert.match(email.subject, /Action needed/);
		assert.match(email.text, /Bounce rate hit 3\.4%/);
		assert.match(email.text, /2026-12-31 12:00 UTC/);
		assert.match(email.text, /export\.csv\?token=abc/);
		assert.match(email.text, /appeal\?accountId=123/);
		assert.doesNotMatch(email.html, /<script>/);
		assert.match(email.html, /&lt;script&gt;/);
	});

	test("export token supports 30-day suspended export links and clamps above 30 days", () => {
		process.env.BETTER_AUTH_SECRET = process.env.BETTER_AUTH_SECRET || "test-secret-for-enforcement-unit-tests-123456";
		const now = Date.parse("2026-12-28T00:00:00Z");
		const accountId = "507f1f77bcf86cd799439011";
		const { token, expiresAt } = createExportToken({ accountId, ttlMs: 90 * 24 * 60 * 60 * 1000 }, now);
		assert.equal(expiresAt.getTime(), now + MAX_EXPORT_LINK_MS);
		const verified = verifyExportToken(token, now + 29 * 24 * 60 * 60 * 1000);
		assert.equal(verified?.accountId, accountId);
		assert.equal(verifyExportToken(token, now + 31 * 24 * 60 * 60 * 1000), null);
	});
});
