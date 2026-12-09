import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { anonymous, as, catchNotFound, form, signIn, startTestApp } from "./helpers/app.mjs";

let app;
let m;
let admin;
let envUser;

before(async () => {
	app = await startTestApp({
		MAILCHEAP_CLOUD: "",
		ADMIN_EMAILS: "ops@example.com",
		ALLOWED_EMAILS: "env-user@example.com",
		EMAIL_FROM: "MailMonk <login@mail.example.com>",
	});
	m = {
		config: await import("../lib/config.js"),
		mcpServer: await import("../lib/mcp/server.js"),
		actions: await import("../app/admin/actions.js"),
		signin: await import("../app/signin/actions.js"),
		auth: await import("../lib/auth.js"),
		apiKeys: await import("../lib/api-keys.js"),
		keyActions: await import("../app/(app)/api-keys/actions.js"),
		accounts: await import("../lib/accounts.js"),
		Account: (await import("../models/Account.js")).default,
		AllowlistEntry: (await import("../models/AllowlistEntry.js")).default,
		AdminAuditLog: (await import("../models/AdminAuditLog.js")).default,
		workspacesRoute: await import("../app/api/admin/workspaces/route.js"),
		allowlistRoute: await import("../app/api/admin/allowlist/route.js"),
		auditRoute: await import("../app/api/admin/audit/route.js"),
	};
	admin = await signIn("ops@example.com");
	envUser = await signIn("env-user@example.com");
});

after(() => app?.stop());

test("brand identity defaults to MailMonk and exposes MCP server info as mailmonk", () => {
	assert.equal(m.config.APP_NAME, "MailMonk");
	assert.equal(m.mcpServer.MCP_SERVER_INFO.name, "mailmonk");
	assert.equal(m.mcpServer.MCP_SERVER_INFO.title, "MailMonk");
});

test("non-admins and anonymous visitors receive 404 on /api/admin/* endpoints and admin actions", async () => {
	for (const caller of [anonymous, (fn) => as(envUser, fn)]) {
		assert.equal((await caller(() => m.workspacesRoute.GET(new Request("http://localhost:3000/api/admin/workspaces")))).status, 404);
		assert.equal(
			(await caller(() =>
				m.workspacesRoute.POST(new Request("http://localhost:3000/api/admin/workspaces", { method: "POST", body: JSON.stringify({ action: "block", accountId: String(envUser.accountId) }) }))
			)).status,
			404
		);
		assert.equal((await caller(() => m.allowlistRoute.GET())).status, 404);
		assert.equal(
			(await caller(() =>
				m.allowlistRoute.POST(new Request("http://localhost:3000/api/admin/allowlist", { method: "POST", body: JSON.stringify({ email: "intruder@example.com" }) }))
			)).status,
			404
		);
		assert.equal(
			(await caller(() => m.allowlistRoute.DELETE(new Request("http://localhost:3000/api/admin/allowlist?email=ops@example.com", { method: "DELETE" })))).status,
			404
		);
		assert.equal((await caller(() => m.auditRoute.GET(new Request("http://localhost:3000/api/admin/audit")))).status, 404);
	}

	assert.equal(await as(envUser, () => catchNotFound(m.actions.addAllowlistAction(null, form({ email: "intruder@example.com" })))), true);
	assert.equal(await as(envUser, () => catchNotFound(m.actions.removeAllowlistAction("env-user@example.com"))), true);
	assert.equal(
		await as(envUser, () => catchNotFound(m.actions.saveAccountMetaAction(null, form({ accountId: String(envUser.accountId), planLabel: "VIP" })))),
		true
	);
});

test("DB-managed beta allowlist gates sign-in and revokes API keys and sessions immediately on removal", async () => {
	const denied = await anonymous(() => m.signin.sendSigninCode(null, form({ email: "beta@example.com" })));
	assert.ok(denied.error, "unlisted user cannot request a sign-in code");

	const addRes = await as(admin, () =>
		m.allowlistRoute.POST(
			new Request("http://localhost:3000/api/admin/allowlist", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ email: "Beta@Example.com", note: "Wave 1 beta" }),
			})
		)
	);
	assert.equal(addRes.status, 201);
	const addedBody = await addRes.json();
	assert.equal(addedBody.entry.email, "beta@example.com");

	const beta = await signIn("beta@example.com");
	const betaSession = await as(beta, () => m.auth.getSession());
	assert.equal(betaSession?.user?.email, "beta@example.com");

	const createdKey = await as(beta, () => m.keyActions.createApiKey(null, form({ name: "Beta CLI", level: "full" })));
	assert.ok(createdKey?.key, "allowlisted user can create API keys");
	assert.ok(await m.apiKeys.authenticateRequest(new Request("http://localhost:3000/api/v1/newsletters", { headers: { authorization: `Bearer ${createdKey.key}` } })));

	// Domain wildcard entries work via admin server action too.
	const domainAdded = await as(admin, () => m.actions.addAllowlistAction(null, form({ email: "@cohort.example", note: "Cohort domain" })));
	assert.equal(domainAdded.ok, true);
	const cohort = await signIn("founder@cohort.example");
	assert.equal((await as(cohort, () => m.auth.getSession()))?.user?.email, "founder@cohort.example");

	// Removing beta@example.com invalidates session and API keys at once.
	const delRes = await as(admin, () =>
		m.allowlistRoute.DELETE(new Request("http://localhost:3000/api/admin/allowlist?email=beta@example.com", { method: "DELETE" }))
	);
	assert.equal(delRes.status, 200);
	assert.equal(await as(beta, () => m.auth.getSession()), null);
	assert.equal(
		await m.apiKeys.authenticateRequest(new Request("http://localhost:3000/api/v1/newsletters", { headers: { authorization: `Bearer ${createdKey.key}` } })),
		null
	);
});

test("manual planLabel, adminNotes, pause/resume API actions, and audit log capture admin operations", async () => {
	const accountId = String(envUser.accountId);

	const metaRes = await as(admin, () =>
		m.workspacesRoute.POST(
			new Request("http://localhost:3000/api/admin/workspaces", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ action: "meta", accountId, planLabel: "Founder Beta", adminNotes: "Migrated from Mailchimp" }),
			})
		)
	);
	assert.equal(metaRes.status, 200);

	const blockRes = await as(admin, () =>
		m.workspacesRoute.POST(
			new Request("http://localhost:3000/api/admin/workspaces", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ action: "block", accountId, reason: "Review bounce rate" }),
			})
		)
	);
	assert.equal(blockRes.status, 200);

	const unblockRes = await as(admin, () =>
		m.workspacesRoute.POST(
			new Request("http://localhost:3000/api/admin/workspaces", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ action: "unblock", accountId }),
			})
		)
	);
	assert.equal(unblockRes.status, 200);

	const listRes = await as(admin, () => m.workspacesRoute.GET(new Request("http://localhost:3000/api/admin/workspaces?q=env-user")));
	assert.equal(listRes.status, 200);
	const { workspaces } = await listRes.json();
	assert.equal(workspaces.length, 1);
	assert.equal(workspaces[0].planLabel, "Founder Beta");
	assert.equal(workspaces[0].adminNotes, "Migrated from Mailchimp");
	assert.equal(workspaces[0].status, "active");

	const auditRes = await as(admin, () => m.auditRoute.GET(new Request(`http://localhost:3000/api/admin/audit?targetId=${accountId}`)));
	assert.equal(auditRes.status, 200);
	const { logs } = await auditRes.json();
	assert.deepEqual(
		logs.map((entry) => entry.action),
		["account.unblock", "account.block", "account.meta"]
	);
	assert.equal(logs[1].reason, "Review bounce rate");
	assert.equal(logs[2].after.planLabel, "Founder Beta");
	assert.equal(logs[0].actor, "ops@example.com");
});
