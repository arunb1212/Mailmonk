import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { describeTrigger } from "../lib/automation-rules.js";
import { simulateAutomationPath } from "../lib/automation-simulator.js";
import { activate, as, callApi, catchRedirect, form, jsonRequest, signIn, startTestApp } from "./helpers/app.mjs";
import { flushAfter } from "./stubs/next-server.mjs";

let app;
let m;

describe("path simulator", () => {
	test("evaluates opened/clicked conditions, tag mutations, email counts, and wait totals", () => {
		const steps = [
			{ id: "e1", type: "email", subject: "Welcome", previewText: "", content: "<p>Hi</p>" },
			{ id: "w1", type: "wait", amount: 2, unit: "days" },
			{ id: "a1", type: "action", action: { type: "add_tag", tag: "onboarded" } },
			{ id: "c1", type: "condition", check: { type: "opened" } },
			{ id: "e_yes", type: "email", parentId: "c1", branch: "yes", subject: "Yes path", previewText: "", content: "<p>Nice</p>" },
			{ id: "c2", type: "condition", parentId: "c1", branch: "yes", check: { type: "tagged", tag: "onboarded" } },
			{ id: "e_tag_yes", type: "email", parentId: "c2", branch: "yes", subject: "VIP", previewText: "", content: "<p>VIP</p>" },
			{ id: "e_tag_no", type: "email", parentId: "c2", branch: "no", subject: "Normal", previewText: "", content: "<p>Standard</p>" },
			{ id: "w_no", type: "wait", parentId: "c1", branch: "no", amount: 3, unit: "hours" },
			{ id: "e_no", type: "email", parentId: "c1", branch: "no", subject: "Reminder", previewText: "", content: "<p>Bump</p>" },
		];

		const yesPath = simulateAutomationPath({ steps, assumedOpened: true });
		assert.equal(yesPath.emailCount, 3);
		assert.equal(yesPath.actionCount, 1);
		assert.equal(yesPath.waitLabel, "2 days");
		assert.equal(yesPath.activeNodeIds.has("e_yes"), true);
		assert.equal(yesPath.activeNodeIds.has("e_tag_yes"), true);
		assert.equal(yesPath.activeNodeIds.has("e_tag_no"), false);
		assert.equal(yesPath.activeNodeIds.has("e_no"), false);
		assert.equal(yesPath.activeNodeIds.has("end:c2:yes"), true);
		assert.equal(yesPath.activeEdgeIds.has("c1-e_yes"), true);
		assert.equal(yesPath.activeEdgeIds.has("c1-w_no"), false);

		const noPath = simulateAutomationPath({ steps, assumedOpened: false });
		assert.equal(noPath.emailCount, 2);
		assert.equal(noPath.waitLabel, "51 hours");
		assert.ok(noPath.totalWaitMs > yesPath.totalWaitMs);
		assert.equal(noPath.activeNodeIds.has("e_no"), true);
		assert.equal(noPath.activeNodeIds.has("e_yes"), false);
		assert.equal(noPath.activeNodeIds.has("end:c1:no"), true);
	});
});

describe("website form submission trigger", () => {
	before(async () => {
		app = await startTestApp({ EMAIL_FROM: "MailMonk <hello@r.mailmonk.ai>" });
		m = {
			apiKeys: await import("../app/(app)/api-keys/actions.js"),
			newsletters: await import("../app/(app)/newsletters/actions.js"),
			postRoute: await import("../app/api/forms/[accessKey]/route.js"),
			AutomationRun: (await import("../models/AutomationRun.js")).default,
		};
	});

	after(() => app?.stop());

	test("enrolls synced active submitters into matching form_submitted automations only", async () => {
		const user = await signIn("form-flow@example.com");
		await activate(user);
		await as(user, () =>
			catchRedirect(
				m.newsletters.saveNewsletter(
					null,
					form({
						name: "Form Flow",
						slug: "form-flow",
						fromEmail: "hello@form-flow.mailcheapmail.com",
						postalAddress: "1 Main St",
					})
				)
			)
		);
		const createdKey = await as(user, () => m.apiKeys.createApiKey(null, form({ name: "Test", level: "full" })));
		const key = createdKey.key;

		const listsRes = await callApi("GET", "/api/v1/newsletters", { key });
		const newsletterId = listsRes.body.newsletters[0].id;

		const formA = (await callApi("POST", "/api/v1/forms", { key, body: { template: "lead", name: "Demo Form" } })).body;
		const formB = (await callApi("POST", "/api/v1/forms", { key, body: { template: "contact", name: "Support Form" } })).body;
		await callApi("PATCH", `/api/v1/forms/${formB.id}`, {
			key,
			body: { contactSync: { enabled: true, tags: ["support"], requireConsent: false } },
		});

		const autoSpecific = (
			await callApi("POST", "/api/v1/automations", {
				key,
				body: {
					newsletter: newsletterId,
					name: "Demo Follow-up",
					trigger: { type: "form_submitted", form: formA.id },
					steps: [{ type: "email", subject: "Thanks for requesting a demo", previewText: "", content: "<p>Let's talk soon.</p>" }],
				},
			})
		).body;
		assert.equal(autoSpecific.trigger.type, "form_submitted");
		assert.equal(autoSpecific.trigger.form.id, formA.id);
		assert.match(describeTrigger({ type: "form_submitted" }, null, "Demo Form"), /Demo Form/);

		const autoAny = (
			await callApi("POST", "/api/v1/automations", {
				key,
				body: {
					newsletter: newsletterId,
					name: "Any Form Follow-up",
					trigger: { type: "form_submitted" },
					steps: [{ type: "email", subject: "Thanks for reaching out", previewText: "", content: "<p>Got your message.</p>" }],
				},
			})
		).body;
		assert.equal(autoAny.trigger.form, null);

		const onSpecific = await callApi("POST", `/api/v1/automations/${autoSpecific.id}/on`, { key });
		assert.equal(onSpecific.status, 200);
		const onAny = await callApi("POST", `/api/v1/automations/${autoAny.id}/on`, { key });
		assert.equal(onAny.status, 200);

		// Submitting formB enters autoAny ("any form"), NOT autoSpecific (pinned to formA).
		const resB = await m.postRoute.POST(
			jsonRequest(`http://localhost:3000/api/forms/${formB.accessKey}`, {
				method: "POST",
				body: { name: "Grace", email: "grace@example.org", message: "Help please" },
			}),
			{ params: Promise.resolve({ accessKey: formB.accessKey }) }
		);
		assert.equal(resB.status, 201);
		await flushAfter();

		const runsSpecificAfterB = await m.AutomationRun.find({ accountId: user.accountId, automationId: autoSpecific.id }).lean();
		const runsAnyAfterB = await m.AutomationRun.find({ accountId: user.accountId, automationId: autoAny.id }).lean();
		assert.equal(runsSpecificAfterB.length, 0);
		assert.equal(runsAnyAfterB.length, 1);
		assert.equal(runsAnyAfterB[0].trigger, "form_submitted");

		// Submitting formA enters autoSpecific AND autoAny.
		const resA = await m.postRoute.POST(
			jsonRequest(`http://localhost:3000/api/forms/${formA.accessKey}`, {
				method: "POST",
				body: { name: "Ada", email: "ada-demo@example.org", company: "Engine Co", consent: true },
			}),
			{ params: Promise.resolve({ accessKey: formA.accessKey }) }
		);
		assert.equal(resA.status, 201);
		await flushAfter();

		const runsSpecificAfterA = await m.AutomationRun.find({ accountId: user.accountId, automationId: autoSpecific.id }).lean();
		const runsAnyAfterA = await m.AutomationRun.find({ accountId: user.accountId, automationId: autoAny.id }).lean();
		assert.equal(runsSpecificAfterA.length, 1);
		assert.equal(runsAnyAfterA.length, 2);
	});
});
