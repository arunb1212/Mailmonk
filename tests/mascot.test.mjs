import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Mascot from "../components/Mascot.jsx";
import {
	MASCOT_CHANGE_EVENT,
	MASCOT_ENABLED,
	MASCOT_STORAGE_KEY,
	MASCOT_VARIANTS,
	getMascotVariant,
	readMascotEnabled,
	setMascotEnabled,
} from "../lib/mascot.js";

function withFakeWindow(initialValue, run) {
	const store = new Map(initialValue === undefined ? [] : [[MASCOT_STORAGE_KEY, initialValue]]);
	const dispatched = [];
	const previousWindow = globalThis.window;
	globalThis.window = {
		localStorage: {
			getItem: (key) => (store.has(key) ? store.get(key) : null),
			setItem: (key, value) => store.set(key, String(value)),
		},
		dispatchEvent: (event) => dispatched.push(event.type),
		addEventListener: () => {},
		removeEventListener: () => {},
	};
	try {
		return run({ store, dispatched });
	} finally {
		if (previousWindow === undefined) delete globalThis.window;
		else globalThis.window = previousWindow;
	}
}

describe("MailMonk mascot module", () => {
	test("registers all three optimized clay monk assets on disk", async () => {
		assert.equal(MASCOT_ENABLED, true);
		assert.deepEqual(Object.keys(MASCOT_VARIANTS).sort(), ["celebrate", "welcome", "zen"]);
		for (const variant of Object.values(MASCOT_VARIANTS)) {
			await access(resolve("public", variant.src.replace(/^\//, "")));
		}
		assert.equal(getMascotVariant("unknown").src, MASCOT_VARIANTS.zen.src);
	});

	test("reads and toggles user preference in localStorage and broadcasts updates", () => {
		withFakeWindow(undefined, ({ store, dispatched }) => {
			assert.equal(readMascotEnabled(), true, "enabled by default");
			setMascotEnabled(false);
			assert.equal(store.get(MASCOT_STORAGE_KEY), "off");
			assert.equal(readMascotEnabled(), false);
			assert.deepEqual(dispatched, [MASCOT_CHANGE_EVENT]);

			setMascotEnabled(true);
			assert.equal(store.get(MASCOT_STORAGE_KEY), "on");
			assert.equal(readMascotEnabled(), true);
			assert.deepEqual(dispatched, [MASCOT_CHANGE_EVENT, MASCOT_CHANGE_EVENT]);
		});
	});

	test("renders mascot image markup cleanly on SSR", () => {
		const html = renderToStaticMarkup(createElement(Mascot, { variant: "celebrate", size: "md" }));
		assert.match(html, /src="\/mascot\/celebrate\.jpg"/);
		assert.match(html, /mascot-float/);
	});
});
