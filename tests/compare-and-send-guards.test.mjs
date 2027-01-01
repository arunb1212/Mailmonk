import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import CompareKitPage from "../app/(site)/compare/kit/page.js";
import CompareMailchimpPage from "../app/(site)/compare/mailchimp/page.js";
import sitemap from "../app/sitemap.js";

describe("SEO comparison pages & send-loop guard wiring", () => {
	test("CompareMailchimpPage renders headline, table, verdict, and CTA", () => {
		const html = renderToStaticMarkup(createElement(CompareMailchimpPage));
		assert.match(html, /Mailchimp vs MailMonk/);
		assert.match(html, /Unsubscribed contacts/);
		assert.match(html, /Bending Spoons/);
		assert.match(html, /\/help\/importing-contacts/);
	});

	test("CompareKitPage renders headline, table, verdict, and CTA", () => {
		const html = renderToStaticMarkup(createElement(CompareKitPage));
		assert.match(html, /Kit vs MailMonk/);
		assert.match(html, /ConvertKit/);
		assert.match(html, /POST \/api\/v1\/transactional/);
		assert.match(html, /\/help\/importing-contacts/);
	});

	test("sitemap includes /compare/mailchimp and /compare/kit", () => {
		const urls = sitemap().map((item) => item.url);
		assert.ok(urls.some((u) => u.endsWith("/compare/mailchimp")));
		assert.ok(urls.some((u) => u.endsWith("/compare/kit")));
	});

	test("sending.js wires credit hold/settle and daily warm-up cap checks", () => {
		const sendingSrc = fs.readFileSync(path.resolve("lib/sending.js"), "utf8");
		assert.match(sendingSrc, /hasCreditWallet/);
		assert.match(sendingSrc, /holdCreditsForCampaign/);
		assert.match(sendingSrc, /settleCampaignCredits/);
		assert.match(sendingSrc, /canSendUnderDailyCap/);
	});

	test("proxy.js allows /compare routes publicly", () => {
		const proxySrc = fs.readFileSync(path.resolve("proxy.js"), "utf8");
		assert.match(proxySrc, /\\\/compare/);
	});
});
