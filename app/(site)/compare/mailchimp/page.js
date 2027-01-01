import ComparisonPage from "@/components/ComparisonPage";
import { APP_NAME } from "@/lib/config";
import { getPageMetadata } from "@/lib/site";

export const metadata = getPageMetadata({
	title: `Mailchimp vs ${APP_NAME} · Fair Pay-Per-Send Alternative (2026)`,
	description: `Compare Mailchimp vs ${APP_NAME}: stop paying for unsubscribed contacts, get a hard prepaid spending cap, 72h fair-play warnings, guaranteed CSV exports, and REST API + MCP.`,
	path: "/compare/mailchimp",
});

export default function CompareMailchimpPage() {
	return (
		<ComparisonPage
			competitorName="Mailchimp"
			badge="2026 Comparison · Switching from Mailchimp"
			headline="Mailchimp vs MailMonk: Stop Paying the Unsubscribed Contact Tax"
			subheadline="With Mailchimp tightening its free tier (250 contacts), billing unsubscribed contacts unless archived, and entering a new acquisition under Bending Spoons, teams are moving to simpler, pay-per-send tools with transparent policies."
			verdictSummary="Keep Mailchimp only if you rely on legacy enterprise add-ons or deeply customized multi-audience workflows you cannot export yet. Choose MailMonk if you want pay-per-email pricing with a hard cap, zero charge for unsubscribed contacts, fair-play warnings before pauses, and built-in REST API + MCP."
			rows={[
				{ label: "Billing model", competitor: "Per stored contact (multi-audience counts twice)", mailmonk: "Prepaid pay-per-send credits (1 credit = 1 accepted email)" },
				{ label: "Unsubscribed contacts", competitor: "Still billed unless manually archived", mailmonk: "Always free & suppressed automatically (0 credits)" },
				{ label: "Spending cap / overages", competitor: "Automatic tier bumps & overage charges", mailmonk: "Hard prepaid cap — campaigns pause safely at 0 credits" },
				{ label: "Account pauses & bans", competitor: "Automated lockouts; no refunds on termination", mailmonk: "72h warning ladder, 30-day no-login CSV export & human appeal" },
				{ label: "Cancellation & refunds", competitor: "Retention prompts; strict no-refund policy", mailmonk: "One-click cancel & pro-rated unused credit refund requests" },
				{ label: "Transactional email", competitor: "Separate Mandrill add-on ($20+/mo)", mailmonk: "Built-in POST /api/v1/transactional included" },
				{ label: "Support SLA", competitor: "Gated live support on lower plans", mailmonk: "Human support on every plan (≤ 1 business day SLA)" },
				{ label: "Ownership & API", competitor: "Closed platform (Intuit → Bending Spoons)", mailmonk: "Open-source AGPL-3.0, REST API, OpenAPI & native MCP" },
			]}
			whenToChooseMailMonk={[
				"You have a growing or seasonal list and only email 1–4 times per month.",
				"You are tired of archiving unsubscribed contacts every month just to stop billing jumps.",
				"You want a guaranteed hard spending limit with zero surprise overages.",
				"You want to de-risk before the Bending Spoons / Mailchimp transition completes in early 2027.",
				"You want visual automations, custom forms, transactional email, and MCP in one dashboard.",
			]}
			whenToKeepCompetitor={[
				"You need native legacy CRM integrations or complex retail ad retargeting already tied to Mailchimp.",
				"Your team relies on an agency lock-in contract where switching isn't approved yet.",
				"You need dozens of pre-built enterprise e-commerce templates out of the box.",
			]}
			migrationSteps={[
				{ step: "01", title: "Export all CSVs", text: "Export subscribed, unsubscribed, and cleaned files from your Mailchimp audience." },
				{ step: "02", title: "Import safely", text: "Upload to MailMonk — unsubscribes and cleaned rows stay suppressed automatically." },
				{ step: "03", title: "Verify DNS", text: "Add SPF, DKIM, and DMARC records with live status checks before sending." },
				{ step: "04", title: "Ramp gently", text: "Start with engaged readers using built-in warm-up pacing to protect inbox placement." },
			]}
			faqs={[
				{
					q: "Does MailMonk really charge 0 for unsubscribed contacts?",
					a: "Yes. You keep your full suppression history so opted-out people are never accidentally re-mailed — and they never consume credits or count against a contact-tier bill.",
				},
				{
					q: "Can I get charged unexpectedly if my list goes viral?",
					a: "No. Prepaid credits act as a strict hard cap. If a campaign needs more credits than available, sending stops safely instead of generating an automatic overage charge.",
				},
				{
					q: "Will importing my old Mailchimp CSV get my account banned?",
					a: "No ban-first surprises. Unsubscribed and cleaned statuses are preserved on import, risky rows are flagged beforehand, and any enforcement starts with a plain-language 72h warning.",
				},
				{
					q: "Can I paste my existing Mailchimp HTML templates?",
					a: "Yes. MailMonk's editor includes sandboxed HTML blocks with live preview and broken-link warnings right alongside the visual block editor.",
				},
			]}
		/>
	);
}
