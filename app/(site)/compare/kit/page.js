import ComparisonPage from "@/components/ComparisonPage";
import { APP_NAME } from "@/lib/config";
import { getPageMetadata } from "@/lib/site";

export const metadata = getPageMetadata({
	title: `Kit (ConvertKit) vs ${APP_NAME} · Fair Creator Alternative (2026)`,
	description: `Compare Kit (formerly ConvertKit) vs ${APP_NAME}: pay only for accepted sends instead of climbing subscriber tiers, with visual automations, forms, web archives, and MCP.`,
	path: "/compare/kit",
});

export default function CompareKitPage() {
	return (
		<ComparisonPage
			competitorName="Kit"
			badge="2026 Comparison · Switching from Kit (ConvertKit)"
			headline="Kit vs MailMonk: Grow Your Audience Without Steep Tier Jumps"
			subheadline="Creators love Kit's focus on writers, yet 2026 price hikes (like the $39/mo Creator tier), subscriber-tier scaling, and occasional automation glitches push budget-conscious newsletters to look for cleaner alternatives."
			verdictSummary="Choose Kit if your business depends on Kit's native Sponsor Network or built-in digital product checkout. Choose MailMonk if you want predictable pay-per-send billing, full open-source ownership, visual drip flows, custom lead forms, and developer-ready API + MCP access."
			rows={[
				{ label: "Billing model", competitor: "Per subscriber bracket (Creator starts ~$39/mo+)", mailmonk: "Prepaid pay-per-send credits (INR ₹40/1k · USD $0.50/1k)" },
				{ label: "Cold / unengaged readers", competitor: "Still billable unless manually pruned", mailmonk: "Free to keep; pay only when accepted emails are sent" },
				{ label: "Spending cap", competitor: "Auto-scales to higher monthly tiers", mailmonk: "Hard prepaid cap — zero surprise renewals" },
				{ label: "Visual automations & forms", competitor: "Included on paid plans", mailmonk: "Included on every workspace + built-in submissions inbox" },
				{ label: "Web archive & newsletter site", competitor: "Creator profile & archive", mailmonk: "Fast themed archive with custom domain support" },
				{ label: "Transactional email API", competitor: "Not designed for app transactional mail", mailmonk: "Built-in POST /api/v1/transactional included" },
				{ label: "AI / agent workflows", competitor: "Limited proprietary API", mailmonk: "Full REST API, OpenAPI spec & native MCP server" },
				{ label: "Lock-in & cancellation", competitor: "Closed SaaS; strict refund terms", mailmonk: "Open-source AGPL-3.0, 1-click cancel & pro-rated refunds" },
			]}
			whenToChooseMailMonk={[
				"Your newsletter list is growing fast, and Kit's monthly subscriber brackets feel too expensive.",
				"You want a clean web archive, welcome flows, and signup forms without paying extra.",
				"You run a SaaS or indie business that wants transactional email + newsletters under one API/MCP.",
				"You value open-source transparency, guaranteed CSV exports, and human support under 1 business day.",
			]}
			whenToKeepCompetitor={[
				"You actively earn revenue from Kit's built-in Creator Network recommendations or Sponsor Network.",
				"You sell digital downloads directly through Kit Commerce without a separate payment page.",
				"Your entire funnel relies on legacy Kit-specific integrations you don't want to move yet.",
			]}
			migrationSteps={[
				{ step: "01", title: "Export Kit CSV", text: "Download subscribers from Kit including tags, first names, and unsubscribed status." },
				{ step: "02", title: "Map automatically", text: "Upload into MailMonk — Kit's headers (first_name, tags, statuses) auto-map cleanly." },
				{ step: "03", title: "Authenticate domain", text: "Verify SPF, DKIM, and DMARC so inbox placement stays strong from day one." },
				{ step: "04", title: "Recreate welcome flow", text: "Build your welcome sequence in the visual automation canvas and test before launching." },
			]}
			faqs={[
				{
					q: "Does MailMonk preserve Kit tags and subscriber names?",
					a: "Yes. The CSV importer automatically detects Kit's first_name, tags, and status columns and previews them before saving anything.",
				},
				{
					q: "Can I keep inactive readers without paying for them?",
					a: "Yes. Storing contacts is free — credits are only consumed when a message is actually accepted by the sending provider.",
				},
				{
					q: "Does MailMonk offer one-click cancellation?",
					a: "Yes. Cancel renewals in one click on /billing with zero retention prompts, and request pro-rated refunds for unused prepaid credits anytime.",
				},
				{
					q: "Can I connect Claude, ChatGPT, or Cursor to my newsletter?",
					a: "Yes. MailMonk includes a native MCP server (/mcp) and full REST API (/api/v1) with scoped API keys and OAuth 2.",
				},
			]}
		/>
	);
}
