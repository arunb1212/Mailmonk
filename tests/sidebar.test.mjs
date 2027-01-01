import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { describe, test } from "node:test";
import { createElement, isValidElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import LayoutDashboard from "../components/LayoutDashboard.jsx";
import NavSideRail from "../components/NavSideRail.jsx";
import NavTopBar from "../components/NavTopBar.jsx";
import { TooltipProvider } from "../components/ui/tooltip.jsx";
import { isSidebarCollapsed, openSidebarVisit, readSidebarVisit, subscribeToSidebarVisits } from "../lib/use-collapsed-sidebar.js";
import { runWithRequest } from "./stubs/next-headers.mjs";

const USER = { name: "Ada", email: "ada@example.com", image: null };
const ACCOUNT = { _id: "6ad8aca8d652cc82ddbb1086", status: "active" };
const LINKS = ["Overview", "Campaigns", "Contacts", "Settings", "Domains", "API keys"];

function findElement(node, type) {
	if (Array.isArray(node)) return node.map((child) => findElement(child, type)).find(Boolean) ?? null;
	if (!isValidElement(node)) return null;
	return node.type === type ? node : findElement(node.props.children, type);
}

describe("the dashboard's floating header and left rail", () => {
	test("LayoutDashboard renders NavTopBar and NavSideRail", async () => {
		const layout = await runWithRequest({ jar: new Map() }, () =>
			LayoutDashboard({ user: USER, account: ACCOUNT, isAdmin: false, children: null })
		);
		assert.ok(findElement(layout, NavTopBar));
		assert.ok(findElement(layout, NavSideRail));
	});

	test("NavTopBar renders the brand link without the duplicate center tab pill", async () => {
		const html = renderToStaticMarkup(
			createElement(TooltipProvider, null, createElement(NavTopBar, { isAdmin: false, switcher: null, notifications: null, userMenu: null }))
		);
		assert.match(html, /<a[^>]*href="\/"[^>]*>.*?MailMonk<\/span><\/a>/);
		assert.doesNotMatch(html, /aria-label="Primary"/);
		const topBar = await readFile(new URL("../components/NavTopBar.jsx", import.meta.url), "utf8");
		assert.match(topBar, /top-\(--plan-bar-height\)/);
		assert.match(topBar, /\bz-30\b/);
		const rail = await readFile(new URL("../components/NavSideRail.jsx", import.meta.url), "utf8");
		assert.match(rail, /top-\[calc\(var\(--plan-bar-height\)\+5\.5rem\)\]/);
	});

	test("NavSideRail renders theme controls and quick-nav tooltips", () => {
		const html = renderToStaticMarkup(
			createElement(TooltipProvider, null, createElement(NavSideRail, { isAdmin: true }))
		);
		assert.match(html, /data-side-rail=""/);
		assert.match(html, /aria-label="Light theme"/);
		assert.match(html, /aria-label="Dark theme"/);
		for (const label of [...LINKS, "Admin"]) {
			assert.match(html, new RegExp(`aria-label="${label}"`), label);
		}
	});

	test("the campaign editor hides the side rail and takes the whole width", async () => {
		const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
		assert.match(css, /html:has\(\[data-campaign-steps\]\)\s+\[data-side-rail\]\s*\{\s*display:\s*none;/);
		const editor = await readFile(new URL("../components/FormCampaign.jsx", import.meta.url), "utf8");
		assert.match(editor, /<div ref=\{rootRef\} data-campaign-steps/);
		assert.doesNotMatch(editor, /\blg:-mt-10\b/);
		assert.match(editor, /md:top-\[calc\(var\(--plan-bar-height\)\+4\.5rem\)\]/);
		const layout = await readFile(new URL("../components/LayoutDashboard.jsx", import.meta.url), "utf8");
		assert.match(layout, /has-\[\[data-campaign-steps\]\]:max-w-none/);

		const seen = [];
		const unsubscribe = subscribeToSidebarVisits(() => seen.push(readSidebarVisit()));
		const endFirst = openSidebarVisit();
		const first = readSidebarVisit();
		endFirst();
		assert.equal(isSidebarCollapsed({ isLeftCollapsed: false, visit: first, expandedVisit: 0 }), true);
		assert.equal(isSidebarCollapsed({ isLeftCollapsed: false, visit: first, expandedVisit: first }), false);
		unsubscribe();
		assert.ok(first > 0);
	});

	test("no tooltip content is conditionally mounted without its trigger", async () => {
		const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
		for (const name of await readdir(new URL("../components/", import.meta.url), { recursive: true })) {
			if (!name.endsWith(".jsx")) continue;
			assert.doesNotMatch(
				await read(`components/${name}`),
				/&& \(?\s*<TooltipContent/,
				`${name}: a tooltip opened without its content has nothing to close it`
			);
		}
	});
});
