import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import SupportWidget from "../components/SupportWidget.jsx";
import Message from "../models/Message.js";

describe("Transactional email & support widget", () => {
	test("Message model allows kind 'transactional'", () => {
		const enumValues = Message.schema.path("kind").enumValues;
		assert.ok(enumValues.includes("transactional"), "Message kind enum includes transactional");
		assert.ok(enumValues.includes("form"), "existing form kind preserved");
	});

	test("SupportWidget renders accessible trigger with data-support-chat", () => {
		const html = renderToStaticMarkup(createElement(SupportWidget, { supportEmail: "help@trymailmonk.com" }));
		assert.match(html, /data-support-chat/);
		assert.match(html, /Open MailMonk support/);
		assert.match(html, /Support/);
	});

	test("send_transactional_email action is registered on POST /transactional", async () => {
		const { getAction } = await import("../lib/actions/registry.js");
		const action = getAction("send_transactional_email");
		assert.ok(action, "send_transactional_email registered");
		assert.equal(action.http.method, "POST");
		assert.equal(action.http.path, "/transactional");
		assert.equal(action.destructive, true);
		assert.equal(action.permission, "full");
		assert.match(action.description, /can't be undone/i);
	});
});
