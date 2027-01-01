import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import {
	FORM_LIMITS,
	cleanFieldKey,
	getFormEmbedSnippets,
	normalizeFormFields,
	validateFormConfig,
	validateSubmissionPayload,
} from "../lib/form-rules.js";
import { activate, as, callApi, catchRedirect, form, jsonRequest, platformEmails, signIn, startTestApp } from "./helpers/app.mjs";
import { flushAfter } from "./stubs/next-server.mjs";
import { sent as sesEmails } from "./stubs/ses.mjs";

let app;
let m;

describe("custom form rules", () => {
	test("normalizes custom fields, options, and rejects invalid redirects", () => {
		const normalized = normalizeFormFields([
			{ key: "Full Name!", label: "Full name", type: "text", required: true },
			{ key: "website", label: "Website URL", type: "text", required: false },
			{ key: "plan", label: "Plan", type: "select", options: "Starter, Pro, Starter" },
		]);
		assert.deepEqual(normalized.map((f) => f.key), ["full_name", "custom_website", "plan"]);
		assert.deepEqual(normalized[2].options, ["Starter", "Pro"]);

		assert.equal(validateFormConfig({ name: "Support", fields: normalized, redirectUrl: "ftp://bad.com" }), "Redirect URL must start with http:// or https://");
		assert.equal(validateFormConfig({ name: "Support", fields: normalized, redirectUrl: "https://example.com/thanks" }), null);
		assert.equal(cleanFieldKey("123 Phone"), "f_123_phone");
	});

	test("validates schema fields, arbitrary extra fields, and payload limits", () => {
		const sampleForm = {
			fields: [
				{ key: "email", label: "Email", type: "email", required: true },
				{ key: "topic", label: "Topic", type: "select", required: true, options: ["Sales", "Help"] },
				{ key: "consent", label: "Consent", type: "checkbox", required: false },
			],
		};

		assert.equal(validateSubmissionPayload(sampleForm, { email: "not-an-email", topic: "Sales" }).error, "Enter a valid email");
		assert.equal(validateSubmissionPayload(sampleForm, { email: "ada@example.com", topic: "Other" }).error, "Invalid choice for Topic");

		const parsed = validateSubmissionPayload(sampleForm, {
			email: "Ada@Example.com",
			topic: "Sales",
			consent: "on",
			custom_note: "Hello from Web3Forms HTML",
			website: "ignored-here",
		});
		assert.equal(parsed.submitterEmail, "ada@example.com");
		assert.equal(parsed.data.consent, true);
		assert.equal(parsed.data.custom_note, "Hello from Web3Forms HTML");
		assert.equal(parsed.data.website, undefined);

		const snippets = getFormEmbedSnippets({ appUrl: "https://mailmonk.site", form: { name: "Contact", accessKey: "mmf_123", ...sampleForm } });
		assert.match(snippets.htmlSnippet, /action="https:\/\/mailmonk\.site\/api\/forms\/mmf_123"/);
		assert.match(snippets.jsSnippet, /fetch\("https:\/\/mailmonk\.site\/api\/forms\/mmf_123"/);
		assert.match(snippets.iframeSnippet, /src="https:\/\/mailmonk\.site\/f\/mmf_123"/);

		const huge = { email: "ada@example.com", topic: "Sales", note: "x".repeat(FORM_LIMITS.maxPayloadBytes + 100) };
		const clipped = validateSubmissionPayload(sampleForm, huge);
		assert.equal(clipped.data.note.length, FORM_LIMITS.maxValueLength);
	});

	test("hosted /f/* routes allow third-party iframe embedding while dashboard stays framed-blocked", async () => {
		const nextConfig = (await import("../next.config.mjs")).default;
		const rules = await nextConfig.headers();
		const hostedRule = rules.find((r) => r.source === "/f/:path*");
		assert.ok(hostedRule, "/f/:path* has embed headers");
		assert.match(hostedRule.headers.find((h) => h.key === "Content-Security-Policy").value, /frame-ancestors \*/);
		assert.equal(hostedRule.headers.some((h) => h.key === "X-Frame-Options"), false);
		const defaultRule = rules.find((r) => r.source.includes("(?!embed/|f/)"));
		assert.ok(defaultRule, "default routes exclude both embed/ and f/");
	});
});

describe("custom form submissions, alerts, replies, and CSV export", () => {
	before(async () => {
		app = await startTestApp({ EMAIL_FROM: "MailMonk <hello@r.mailmonk.ai>" });
		m = {
			apiKeys: await import("../app/(app)/api-keys/actions.js"),
			newsletters: await import("../app/(app)/newsletters/actions.js"),
			postRoute: await import("../app/api/forms/[accessKey]/route.js"),
			formsLib: await import("../lib/forms.js"),
			Form: (await import("../models/Form.js")).default,
			FormSubmission: (await import("../models/FormSubmission.js")).default,
			Contact: (await import("../models/Contact.js")).default,
		};
	});

	after(() => app?.stop());

	async function setupUser(email, slug) {
		const user = await signIn(email);
		await activate(user);
		await as(user, () =>
			catchRedirect(
				m.newsletters.saveNewsletter(
					null,
					form({
						name: `${slug} news`,
						slug,
						fromEmail: `hello@${slug}.mailcheapmail.com`,
						postalAddress: "1 Main St",
					})
				)
			)
		);
		const created = await as(user, () => m.apiKeys.createApiKey(null, form({ name: "Form test", level: "full" })));
		user.key = created.key;
		user.slug = slug;
		return user;
	}

	test("creates form, enforces recipient & domain checks, saves submission, syncs contact, sends alert & auto-reply + manual reply + safe CSV", async () => {
		const user = await setupUser("forms-owner@example.com", "forms-owner");
		const createRes = await callApi("POST", "/api/v1/forms", {
			key: user.key,
			body: { template: "lead", name: "Sales Inquiry" },
		});
		assert.equal(createRes.status, 201);
		const created = createRes.body;
		assert.ok(created.accessKey.startsWith("mmf_"));

		// Unverified stranger cannot be added to alert recipients.
		const badUpdate = await callApi("PATCH", `/api/v1/forms/${created.id}`, {
			key: user.key,
			body: { alert: { enabled: true, recipients: ["stranger@random-domain.example"] } },
		});
		assert.equal(badUpdate.status, 400);

		const updateRes = await callApi("PATCH", `/api/v1/forms/${created.id}`, {
			key: user.key,
			body: { allowedDomains: ["mysite.com"] },
		});
		assert.equal(updateRes.status, 200);

		// Disallowed origin fails with 403.
		const wrongOrigin = await m.postRoute.POST(
			jsonRequest(`http://localhost:3000/api/forms/${created.accessKey}`, {
				method: "POST",
				headers: { Origin: "https://other.com" },
				body: { name: "Ada", email: "ada@example.org", company: "Acme", consent: true },
			}),
			{ params: Promise.resolve({ accessKey: created.accessKey }) }
		);
		assert.equal(wrongOrigin.status, 403);

		// Honeypot submission silently returns ok without creating DB submission.
		const botsBefore = await m.FormSubmission.countDocuments({ formId: created.id }).setOptions({ crossAccount: true });
		const botRes = await m.postRoute.POST(
			jsonRequest(`http://localhost:3000/api/forms/${created.accessKey}`, {
				method: "POST",
				headers: { Origin: "https://www.mysite.com" },
				body: { website: "https://spam.invalid", name: "Bot", email: "bot@spam.invalid" },
			}),
			{ params: Promise.resolve({ accessKey: created.accessKey }) }
		);
		assert.equal(botRes.status, 200);
		assert.equal(await m.FormSubmission.countDocuments({ formId: created.id }).setOptions({ crossAccount: true }), botsBefore);

		const emailsBefore = platformEmails.length;
		const sesBefore = sesEmails.length;
		const submitRes = await m.postRoute.POST(
			jsonRequest(`http://localhost:3000/api/forms/${created.accessKey}`, {
				method: "POST",
				headers: { Origin: "https://app.mysite.com" },
				body: {
					name: "Ada Lovelace",
					email: "ada@example.org",
					company: "=CMD|' /C calc'!A0",
					interest: "Product demo",
					consent: true,
				},
			}),
			{ params: Promise.resolve({ accessKey: created.accessKey }) }
		);
		assert.equal(submitRes.status, 201);
		const submitJson = await submitRes.json();
		assert.equal(submitJson.ok, true);
		await flushAfter();

		// Stored in MongoDB, Contact synced, Owner alert sent, Submitter auto-reply sent via SES.
		const listSubs = await callApi("GET", `/api/v1/forms/${created.id}/submissions`, { key: user.key });
		assert.equal(listSubs.status, 200);
		assert.equal(listSubs.body.submissions.length, 1);
		const sub = listSubs.body.submissions[0];
		assert.equal(sub.submitterEmail, "ada@example.org");
		assert.equal(sub.sourceDomain, "app.mysite.com");

		const syncedContact = await m.Contact.findOne({ accountId: user.accountId, email: "ada@example.org" }).lean();
		assert.ok(syncedContact);
		assert.deepEqual(syncedContact.tags, ["lead"]);

		const newAlerts = platformEmails.slice(emailsBefore);
		assert.ok(newAlerts.some((email) => email.to.includes("forms-owner@example.com") && email.reply_to === "ada@example.org"));
		const newReplies = sesEmails.slice(sesBefore);
		assert.ok(newReplies.some((email) => email.to === "ada@example.org" && email.subject === "Thanks for your request"));
		assert.ok(sub.autoReplySentAt);

		// Manual reply from dashboard inbox marks submission read and emails submitter.
		const sesBeforeManual = sesEmails.length;
		const replyRes = await callApi("POST", `/api/v1/forms/${created.id}/submissions/${sub.id}/reply`, {
			key: user.key,
			body: { subject: "Demo time", body: "Hi Ada, let's meet tomorrow!" },
		});
		assert.equal(replyRes.status, 200);
		assert.equal(replyRes.body.status, "read");
		assert.equal(replyRes.body.lastReply.subject, "Demo time");
		assert.equal(sesEmails.length, sesBeforeManual + 1);

		// CSV export prevents spreadsheet formula injection.
		const storedForm = await m.Form.findOne({ accountId: user.accountId, _id: created.id }).lean();
		const csv = await m.formsLib.buildSubmissionsCsv({ _id: user.accountId }, storedForm);
		assert.match(csv, /'=CMD\|' \/C calc'!A0/);

		// Another account cannot access this form.
		const stranger = await setupUser("stranger-forms@example.com", "stranger-forms");
		const denied = await callApi("GET", `/api/v1/forms/${created.id}`, { key: stranger.key });
		assert.equal(denied.status, 404);
	});
});
