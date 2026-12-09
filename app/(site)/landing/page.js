import Image from "next/image";
import Link from "next/link";
import {
	ArrowRight,
	Bot,
	CheckCircle2,
	FileEdit,
	Globe,
	KeyRound,
	MailCheck,
	Send,
	ShieldAlert,
	ShieldCheck,
	Sparkles,
	Upload,
	Users,
} from "lucide-react";
import FormWaitlist from "@/components/FormWaitlist";
import LandingShowcase from "@/components/LandingShowcase";
import PriceCalculator from "@/components/PriceCalculator";
import { Button } from "@/components/ui/button";

export const metadata = {
	title: "MailMonk · Calm email newsletters for teams and AI agents",
	description:
		"Import your subscribers, write clean newsletters, verify your sending domain, and send safely from one dashboard, REST API, or MCP.",
};

const HOW_IT_WORKS = [
	{
		step: "01",
		icon: Globe,
		title: "Connect a sender domain",
		description:
			"Start sending immediately from a shared MailMonk address, or add your own domain with guided DKIM, SPF, and DMARC checks.",
	},
	{
		step: "02",
		icon: Upload,
		title: "Import or collect subscribers",
		description:
			"Upload a CSV from Mailchimp, Substack, Kit, or Beehiiv—or drop our embeddable signup form onto any website.",
	},
	{
		step: "03",
		icon: FileEdit,
		title: "Write & run pre-send checks",
		description:
			"Compose in the calm block editor (or HTML), personalize with merge tags, send test emails, and catch broken links before launch.",
	},
	{
		step: "04",
		icon: Send,
		title: "Send or schedule safely",
		description:
			"Launch immediately or schedule by timezone. Built-in warmup pacing, bounce guards, and one-click unsubscribe protect your sender score.",
	},
];

const FEATURE_CARDS = [
	{
		icon: FileEdit,
		title: "Editor & Pre-Send Review",
		description:
			"Write clean issues with headings, buttons, images, merge tags ({{first_name}}), custom reader fields, live previews, and automated link/content checks.",
	},
	{
		icon: Users,
		title: "Contacts, Imports & Segments",
		description:
			"Import from Mailchimp, Substack, Beehiiv, or CSV while preserving unsubscribes. Tag readers, filter by opens/clicks, and export CSVs anytime.",
	},
	{
		icon: Globe,
		title: "Custom Domains & Live DNS Health",
		description:
			"Step-by-step DKIM and Return-Path setup, Cloudflare proxy detection, DMARC status checks, and daily monitoring that alerts before mail drops.",
	},
	{
		icon: MailCheck,
		title: "Newsletter Archive & Signup Forms",
		description:
			"Every newsletter automatically gets a fast themed public website for past issues plus a lightweight signup form embed for your own site.",
	},
	{
		icon: Bot,
		title: "REST API & Native MCP Server",
		description:
			"Connect ChatGPT, Claude, Cursor, or Codex in minutes via OAuth or scoped API keys (full-access or signups-only) using /api/v1 and /mcp.",
	},
	{
		icon: KeyRound,
		title: "Teams, Allowlists & Admin Console",
		description:
			"Invite team admins or editors per newsletter, control beta workspace access with allowlists and manual tiers, and inspect every admin audit event.",
	},
];

export default function LandingPage() {
	return (
		<main className="mx-auto flex w-full max-w-(--site-width) flex-col gap-16 px-4 pt-8 pb-20 sm:gap-20 sm:px-6 sm:pt-12 lg:px-8">
			{/* Hero + Instant Waitlist + Product Preview */}
			<section className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
				<div className="flex flex-col gap-6 lg:col-span-6">
					<div className="inline-flex w-fit items-center gap-2 rounded-full bg-card px-3.5 py-1.5 text-xs font-medium text-foreground shadow-border">
						<span className="size-2 rounded-full bg-brand" aria-hidden="true" />
						Invite-only beta · Simple newsletter sending &amp; API
					</div>

					<div className="flex flex-col gap-4">
						<h1 className="font-heading text-4xl leading-[1.08] font-bold tracking-tight text-balance sm:text-5xl">
							Send calmer newsletters &amp; forms built for teams and AI agents.
						</h1>
						<p className="max-w-xl text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">
							MailMonk gives you everything needed to grow a list, verify your domain, write great emails, and track deliverability — from a crisp dashboard or directly through REST &amp; MCP.
						</p>
					</div>

					<div id="waitlist" className="rounded-3xl bg-card p-5 shadow-border sm:p-6">
						<div className="mb-3 flex flex-wrap items-center justify-between gap-2">
							<p className="font-heading text-sm font-semibold tracking-tight">Join the early access waitlist</p>
							<span className="text-xs text-muted-foreground">Approved batches weekly</span>
						</div>
						<FormWaitlist idPrefix="hero" />
					</div>

					<div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground sm:text-sm">
						<span className="inline-flex items-center gap-1.5">
							<CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
							Free during beta onboarding
						</span>
						<span aria-hidden="true">·</span>
						<span className="inline-flex items-center gap-1.5">
							<CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
							Unsubscribed contacts never count toward limits
						</span>
						<span aria-hidden="true">·</span>
						<Link href="/signin" className="inline-flex items-center gap-1 font-medium text-foreground underline underline-offset-4 hover:text-brand">
							Already approved? Sign in
							<ArrowRight className="size-3.5" />
						</Link>
					</div>
				</div>

				{/* Right column: real app preview bento stack */}
				<div className="animate-enter flex flex-col gap-3.5 lg:col-span-6">
					<div className="overflow-hidden rounded-3xl bg-card p-2.5 shadow-float transition-transform duration-300 ease-out hover:-translate-y-0.5">
						<div className="flex items-center justify-between px-2.5 pt-1 pb-2">
							<div className="flex items-center gap-1.5" aria-hidden="true">
								<span className="size-2.5 rounded-full bg-border" />
								<span className="size-2.5 rounded-full bg-border" />
								<span className="size-2.5 rounded-full bg-border" />
							</div>
							<span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
								<span className="relative flex size-1.5" aria-hidden="true">
									<span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
									<span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
								</span>
								Live MailMonk Dashboard
							</span>
							<a href="#screenshots" className="text-xs font-medium text-muted-foreground hover:text-foreground">
								All screens
							</a>
						</div>
						<div className="overflow-hidden rounded-2xl border border-border/60 bg-background">
							<Image
								src="/screenshots/overview.png"
								alt="MailMonk dashboard showing subscriber count, campaign metrics, deliverability health, and API status"
								width={1440}
								height={900}
								priority
								className="block h-auto w-full object-cover object-top"
							/>
						</div>
					</div>

					<div className="grid grid-cols-3 gap-3">
						<div
							style={{ "--stagger": 1 }}
							className="animate-enter rounded-2xl bg-brand p-4 text-brand-foreground shadow-xs transition-transform duration-300 ease-out hover:-translate-y-0.5"
						>
							<p className="text-xs font-medium opacity-85">Reputation</p>
							<p className="mt-1 font-heading text-xl font-bold tabular-nums">Auto-pause</p>
							<p className="mt-0.5 text-[11px] opacity-85">Stops bad sends fast</p>
						</div>
						<div
							style={{ "--stagger": 2 }}
							className="animate-enter rounded-2xl bg-card p-4 shadow-border transition-transform duration-300 ease-out hover:-translate-y-0.5"
						>
							<p className="text-xs font-medium text-muted-foreground">Imports</p>
							<p className="mt-1 font-heading text-xl font-bold tabular-nums">1-click</p>
							<p className="mt-0.5 text-[11px] text-muted-foreground">Mailchimp, Kit, CSV</p>
						</div>
						<div
							style={{ "--stagger": 3 }}
							className="animate-enter rounded-2xl bg-card p-4 shadow-border transition-transform duration-300 ease-out hover:-translate-y-0.5"
						>
							<p className="text-xs font-medium text-muted-foreground">Automation</p>
							<p className="mt-1 font-heading text-xl font-bold tabular-nums">API + MCP</p>
							<p className="mt-0.5 text-[11px] text-muted-foreground">OpenAPI &amp; OAuth 2</p>
						</div>
					</div>
				</div>
			</section>

			{/* Live Pay-Per-Send Pricing Calculator right up front */}
			<section id="calculator" className="flex flex-col gap-5 scroll-mt-20">
				<div className="flex flex-wrap items-end justify-between gap-4">
					<div className="flex flex-col gap-2">
						<span className="text-xs font-semibold tracking-wider text-brand uppercase">Pay-per-send calculator</span>
						<h2 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
							Calculate your monthly sending cost
						</h2>
						<p className="max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
							Pay only for accepted emails you send—never for stored or unsubscribed contacts.
						</p>
					</div>
					<Button asChild variant="outline" className="rounded-full">
						<Link href="/pricing">Full pricing &amp; FAQ</Link>
					</Button>
				</div>
				<PriceCalculator />
			</section>

			{/* How to Send an Email — Step by step for everyone */}
			<section id="how-to-send" className="flex flex-col gap-6 scroll-mt-20">
				<div className="flex flex-wrap items-end justify-between gap-4">
					<div className="flex flex-col gap-2">
						<span className="text-xs font-semibold tracking-wider text-brand uppercase">Step-by-step workflow</span>
						<h2 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">How you send your first email on MailMonk</h2>
						<p className="max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
							You do not need an engineering team to run clean newsletters. Follow four plain steps from setup to inbox.
						</p>
					</div>
					<Button asChild variant="outline" className="rounded-full">
						<Link href="/help/getting-started">Read getting-started guide</Link>
					</Button>
				</div>

				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
					{HOW_IT_WORKS.map(({ step, icon: Icon, title, description }) => (
						<article key={step} className="flex flex-col justify-between gap-4 rounded-3xl bg-card p-5 shadow-border">
							<div className="flex flex-col gap-3">
								<div className="flex items-center justify-between">
									<span className="grid size-10 place-items-center rounded-2xl bg-secondary text-foreground">
										<Icon className="size-4.5" aria-hidden="true" />
									</span>
									<span className="font-mono text-xs font-semibold text-muted-foreground">{step}</span>
								</div>
								<h3 className="font-heading text-base font-semibold tracking-tight">{title}</h3>
								<p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
							</div>
							<div className="h-1 w-10 rounded-full bg-brand/25" aria-hidden="true" />
						</article>
					))}
				</div>
			</section>

			{/* Interactive Live App Screenshots */}
			<section id="screenshots" className="flex flex-col gap-5 scroll-mt-20">
				<div className="flex flex-col gap-2">
					<span className="text-xs font-semibold tracking-wider text-brand uppercase">Inside the app</span>
					<h2 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">Take a look around MailMonk</h2>
					<p className="max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
						Every screenshot below is captured straight from the running application — the same workspace you get once approved.
					</p>
				</div>
				<LandingShowcase />
			</section>

			{/* Complete Feature Bento Grid */}
			<section id="features" className="flex flex-col gap-6 scroll-mt-20">
				<div className="flex flex-col gap-2">
					<span className="text-xs font-semibold tracking-wider text-brand uppercase">Every feature included</span>
					<h2 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">Everything needed to write, grow, and deliver</h2>
					<p className="max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
						No hidden feature walls for domains, segments, webhooks, or AI integrations.
					</p>
				</div>

				<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
					{/* Featured Coral Guardrails Card */}
					<article className="flex flex-col justify-between gap-5 rounded-3xl bg-brand p-6 text-brand-foreground shadow-xs md:col-span-2 lg:col-span-1">
						<div className="flex flex-col gap-3">
							<span className="grid size-10 place-items-center rounded-2xl bg-white/20 text-white">
								<ShieldAlert className="size-5" aria-hidden="true" />
							</span>
							<h3 className="font-heading text-lg font-bold tracking-tight">Deliverability First — Built In</h3>
							<p className="text-sm leading-relaxed opacity-90">
								MailMonk automatically pauses risky campaigns if bounce or spam rates spike, tracks global hard bounces, warms new domains gently for Gmail, and monitors Gmail Postmaster telemetry.
							</p>
						</div>
						<div className="flex flex-wrap gap-2 text-xs font-medium">
							<span className="rounded-full bg-white/20 px-3 py-1">List cleanup emails</span>
							<span className="rounded-full bg-white/20 px-3 py-1">One-click unsubscribe</span>
						</div>
					</article>

					{FEATURE_CARDS.map(({ icon: Icon, title, description }) => (
						<article key={title} className="flex flex-col gap-3 rounded-3xl bg-card p-6 shadow-border">
							<span className="grid size-10 place-items-center rounded-2xl bg-secondary text-foreground">
								<Icon className="size-4.5" aria-hidden="true" />
							</span>
							<h3 className="font-heading text-base font-semibold tracking-tight">{title}</h3>
							<p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
						</article>
					))}
				</div>
			</section>

			{/* Bottom Waitlist CTA Card */}
			<section className="grid items-center gap-6 rounded-3xl bg-card p-6 shadow-float sm:p-10 lg:grid-cols-12">
				<div className="flex flex-col gap-3 lg:col-span-6">
					<div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-foreground">
						<Sparkles className="size-3.5 text-brand" aria-hidden="true" />
						Open-source AGPL · Self-hosted or Managed Beta
					</div>
					<h2 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">Ready to try MailMonk for your newsletter?</h2>
					<p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
						Leave your email below to join our next onboarding wave. If an admin has already added your address to the allowlist, sign in right away.
					</p>
					<div className="mt-1 flex flex-wrap items-center gap-3">
						<Button asChild variant="outline" className="rounded-full">
							<Link href="/signin">
								<ShieldCheck className="size-4" />
								Sign in to workspace
							</Link>
						</Button>
						<Button asChild variant="outline" className="rounded-full">
							<a href="#calculator">Calculate pricing</a>
						</Button>
						<Button asChild variant="ghost" className="rounded-full text-muted-foreground">
							<Link href="/docs">Explore API &amp; MCP docs</Link>
						</Button>
					</div>
				</div>
				<div className="rounded-2xl bg-secondary/50 p-5 lg:col-span-6">
					<FormWaitlist idPrefix="bottom" />
				</div>
			</section>
		</main>
	);
}
