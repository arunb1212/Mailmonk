import Link from "next/link";
import { Check, HelpCircle } from "lucide-react";
import PriceCalculator from "@/components/PriceCalculator";
import { Button } from "@/components/ui/button";
import { getPageMetadata } from "@/lib/site";

export const metadata = getPageMetadata({
	title: "Pricing",
	description: "Pay per email sent with transparent INR and USD pricing. Unsubscribed contacts are never billed.",
	path: "/pricing",
});

const INCLUDED = [
	"Block editor with pre-send deliverability & link checks",
	"Mailchimp, Substack, Kit, Beehiiv & CSV imports",
	"Unlimited tags, segments & custom fields",
	"Custom sending domains with live DKIM & DMARC checks",
	"Public archive website + embeddable signup forms",
	"REST API & native MCP server for AI assistants",
];

const FAQS = [
	{
		q: "How do MailMonk Cloud plans work?",
		a: "Pick the monthly or yearly tier that matches your send volume and check out through Dodo Payments using cards, UPI, Apple Pay, or local wallets. You can upgrade, downgrade, or cancel anytime from Billing.",
	},
	{
		q: "Do I pay for unsubscribed or bounced contacts?",
		a: "Never. We only count accepted outgoing emails. Unsubscribed, bounced, and inactive stored subscribers cost $0 / ₹0.",
	},
	{
		q: "What happens if I want to self-host instead?",
		a: "MailMonk is AGPL-3.0 open-source software. You can inspect the source code anytime and self-host on your own Node.js + MongoDB server.",
	},
];

export default function PricingPage() {
	return (
		<main className="mx-auto flex w-full max-w-(--site-width) flex-col gap-12 px-4 pt-10 pb-20 sm:px-6 lg:px-8">
			<section className="flex flex-col gap-3">
				<span className="w-fit rounded-full bg-card px-3.5 py-1 text-xs font-medium text-foreground shadow-border">
					Simple pay-per-send model
				</span>
				<h1 className="font-heading text-3xl font-bold tracking-tight text-balance sm:text-5xl">
					Pay for emails you send, never for your list size.
				</h1>
				<p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
					Estimate your monthly cost in INR or USD. Unsubscribed, bounced, and inactive contacts are never billed.
				</p>
			</section>

			<PriceCalculator />

			<section className="grid gap-6 rounded-3xl bg-card p-6 shadow-border sm:p-8 lg:grid-cols-12">
				<div className="flex flex-col gap-2 lg:col-span-5">
					<h2 className="font-heading text-xl font-bold tracking-tight">Included in every workspace</h2>
					<p className="text-sm text-muted-foreground">
						We never gate essential deliverability tools, API access, or team roles behind expensive enterprise plans.
					</p>
					<div className="mt-3 flex flex-wrap gap-2.5">
						<Button asChild className="rounded-full bg-brand text-brand-foreground hover:bg-brand-deep">
							<Link href="/billing">Choose a MailMonk plan</Link>
						</Button>
						<Button asChild variant="outline" className="rounded-full">
							<Link href="/docs">Explore API &amp; MCP docs</Link>
						</Button>
					</div>
				</div>
				<ul className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
					{INCLUDED.map((item) => (
						<li key={item} className="flex items-start gap-2.5 rounded-2xl bg-secondary/50 p-3.5 text-sm">
							<Check className="mt-0.5 size-4 shrink-0 text-brand" />
							<span>{item}</span>
						</li>
					))}
				</ul>
			</section>

			<section className="flex flex-col gap-5">
				<div className="flex items-center gap-2">
					<HelpCircle className="size-4 text-brand" />
					<h2 className="font-heading text-xl font-bold tracking-tight">Common billing questions</h2>
				</div>
				<div className="grid gap-4 md:grid-cols-3">
					{FAQS.map(({ q, a }) => (
						<article key={q} className="flex flex-col gap-2 rounded-3xl bg-card p-6 shadow-border">
							<h3 className="font-heading text-base font-semibold tracking-tight">{q}</h3>
							<p className="text-sm leading-relaxed text-muted-foreground">{a}</p>
						</article>
					))}
				</div>
			</section>
		</main>
	);
}
