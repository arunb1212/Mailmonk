import Image from "next/image";
import Link from "next/link";
import {
	ArrowRight,
	ArrowLeftRight,
	Bot,
	CheckCircle2,
	ClipboardList,
	FileEdit,
	Globe,
	Send,
	ShieldAlert,
	ShieldCheck,
	Sparkles,
	Upload,
	Users,
	Workflow,
	XCircle,
} from "lucide-react";
import FormWaitlist from "@/components/FormWaitlist";
import LandingShowcase from "@/components/LandingShowcase";
import PriceCalculator from "@/components/PriceCalculator";
import { Button } from "@/components/ui/button";

export const metadata = {
	title: "MailMonk · Simple email newsletters, automations & API",
	description:
		"Import your subscribers, write clean newsletters, automate follow-ups, capture website leads, and send safely from one clear dashboard, REST API, or MCP.",
};

const HOW_IT_WORKS = [
	{
		step: "01",
		icon: Upload,
		title: "Import readers or embed a form",
		description:
			"Upload a CSV from Mailchimp, Substack, Kit, or Beehiiv while keeping unsubscribes intact—or drop a MailMonk signup/contact form onto your site.",
	},
	{
		step: "02",
		icon: Globe,
		title: "Verify your sending domain",
		description:
			"Start right away on a shared address or add your own domain with step-by-step DKIM, SPF, Return-Path, and DMARC checks.",
	},
	{
		step: "03",
		icon: FileEdit,
		title: "Write issues or build visual flows",
		description:
			"Compose campaigns in the distraction-free block editor, set up automated welcome drips visually, and catch broken links before sending.",
	},
	{
		step: "04",
		icon: Send,
		title: "Send & track in your dashboard",
		description:
			"Launch immediately or schedule by time zone. Built-in warm-up pacing, bounce guards, and live open/click charts keep everything easy to follow.",
	},
];

const FEATURE_CARDS = [
	{
		icon: FileEdit,
		title: "Newsletter Editor & Safety Checks",
		description:
			"Write clean emails with headings, buttons, images, merge tags ({{first_name}}), custom reader fields, desktop/mobile previews, and link checks.",
	},
	{
		icon: Users,
		title: "Subscribers, Segments & Archive",
		description:
			"Import lists from Mailchimp, Substack, or CSV, segment readers by opens or clicks, and publish every issue to a fast themed web archive.",
	},
	{
		icon: Workflow,
		title: "Visual Drip Automations",
		description:
			"Design welcome series and behavior-based follow-ups visually with wait delays, open/click conditions, and automatic subscriber tags.",
	},
	{
		icon: Globe,
		title: "Custom Domains & DNS Health",
		description:
			"Guided DKIM and Return-Path setup, Cloudflare proxy detection, DMARC status checks, and scheduled monitoring that alerts before mail drops.",
	},
	{
		icon: ClipboardList,
		title: "Built-In Website Forms & Inbox",
		description:
			"Collect newsletter signups or contact/lead submissions via HTML POST, React, or iframe with instant auto-replies, alerts, and CSV exports.",
	},
	{
		icon: Bot,
		title: "REST API & Native MCP Server",
		description:
			"Connect ChatGPT, Claude, Cursor, or Codex in minutes via OAuth or scoped API keys using /api/v1 and /mcp—including campaigns, forms, and flows.",
	},
];

export default function LandingPage() {
	return (
		<main className="mx-auto flex w-full max-w-(--site-width) flex-col gap-16 px-4 pt-8 pb-20 sm:gap-20 sm:px-6 sm:pt-12 lg:px-8">
			{/* Hero + Waitlist + Real MailMonk Dashboard Preview */}
			<section className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
				<div className="flex flex-col gap-6 lg:col-span-6">
					<div className="inline-flex w-fit items-center gap-2 rounded-full bg-card px-3.5 py-1.5 text-xs font-medium text-foreground shadow-border">
						<span className="size-2 rounded-full bg-brand" aria-hidden="true" />
						trymailmonk.com · Email newsletters, automations &amp; API
					</div>

					<div className="flex flex-col gap-4">
						<h1 className="font-heading text-4xl leading-[1.08] font-bold tracking-tight text-balance sm:text-5xl">
							Send calm newsletters &amp; automations from one simple dashboard.
						</h1>
						<p className="max-w-xl text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">
							MailMonk gives you one clear workspace to grow your subscriber list, write great campaigns, automate follow-ups, collect website signups, and protect deliverability—via dashboard, REST API, or MCP.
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
							Pay only per email sent
						</span>
						<span aria-hidden="true">·</span>
						<span className="inline-flex items-center gap-1.5">
							<CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
							Campaigns, automations &amp; forms included
						</span>
						<span aria-hidden="true">·</span>
						<Link href="/signin" className="inline-flex items-center gap-1 font-medium text-foreground underline underline-offset-4 hover:text-brand">
							Already approved? Sign in
							<ArrowRight className="size-3.5" />
						</Link>
					</div>
				</div>

				{/* Right column: real Dashboard screenshot + 3 plain-English highlights */}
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
								All screens ↓
							</a>
						</div>
						<div className="overflow-hidden rounded-2xl border border-border/60 bg-background">
							<Image
								src="/screenshots/overview.png"
								alt="MailMonk dashboard showing subscriber count, campaign metrics, sending volume, deliverability health, and API quick links"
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
							<p className="text-xs font-medium opacity-85">Deliverability</p>
							<p className="mt-1 font-heading text-xl font-bold tabular-nums">Auto-pause</p>
							<p className="mt-0.5 text-[11px] opacity-85">Stops bad sends fast</p>
						</div>
						<div
							style={{ "--stagger": 2 }}
							className="animate-enter rounded-2xl bg-card p-4 shadow-border transition-transform duration-300 ease-out hover:-translate-y-0.5"
						>
							<p className="text-xs font-medium text-muted-foreground">Workflows</p>
							<p className="mt-1 font-heading text-xl font-bold tabular-nums">Flows + Forms</p>
							<p className="mt-0.5 text-[11px] text-muted-foreground">Visual drips &amp; signups</p>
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

			{/* Mailchimp Exit / Fair Alternative Section (grounded in Dec 2026 customer research) */}
			<section id="switch" className="flex flex-col gap-6 rounded-3xl bg-card p-6 shadow-border scroll-mt-20 sm:p-8 lg:p-10">
				<div className="flex flex-wrap items-end justify-between gap-4">
					<div className="flex flex-col gap-2">
						<span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-semibold tracking-wider text-brand uppercase">
							<ArrowLeftRight className="size-3.5" aria-hidden="true" />
							Switching from Mailchimp
						</span>
						<h2 className="font-heading text-2xl font-bold tracking-tight text-balance sm:text-3xl">
							Move off legacy pricing before your next surprise renewal.
						</h2>
						<p className="max-w-2xl text-sm leading-relaxed text-pretty text-muted-foreground sm:text-base">
							With Mailchimp changing hands again and contact-based bills climbing fast, teams are auditing exits now. MailMonk keeps unsubscribes suppressed automatically, enforces a hard spending cap, and never locks your data behind ticket queues.
						</p>
					</div>
					<Button asChild variant="outline" className="rounded-full">
						<Link href="/help/importing-contacts">See import guide</Link>
					</Button>
				</div>

				<div className="grid gap-4 md:grid-cols-2">
					<div className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-secondary/40 p-5">
						<p className="font-heading text-sm font-semibold text-foreground">What pushes teams off Mailchimp &amp; legacy ESPs</p>
						<ul className="flex flex-col gap-2.5 text-sm text-muted-foreground">
							<li className="flex items-start gap-2.5">
								<XCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
								<span>Unsubscribed and dormant contacts keep inflating monthly billing tiers unless manually archived.</span>
							</li>
							<li className="flex items-start gap-2.5">
								<XCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
								<span>Automatic overage charges and corporate buyouts with no hard spending limit.</span>
							</li>
							<li className="flex items-start gap-2.5">
								<XCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
								<span>Sudden automated lockouts with restricted data exports and bot-only lower-tier support.</span>
							</li>
						</ul>
					</div>

					<div className="flex flex-col gap-3 rounded-2xl border border-brand/25 bg-brand/5 p-5">
						<p className="font-heading text-sm font-semibold text-foreground">How MailMonk handles it instead</p>
						<ul className="flex flex-col gap-2.5 text-sm text-foreground/90">
							<li className="flex items-start gap-2.5">
								<CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
								<span><strong>Pay only per email accepted:</strong> unsubscribed contacts stay free and are never billed.</span>
							</li>
							<li className="flex items-start gap-2.5">
								<CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
								<span><strong>Fair-play enforcement:</strong> plain-language warnings, guaranteed CSV export, and human appeals.</span>
							</li>
							<li className="flex items-start gap-2.5">
								<CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
								<span><strong>Safe migration built in:</strong> Mailchimp CSV mapping, suppression transfer, HTML blocks, and staggered warm-up.</span>
							</li>
						</ul>
					</div>
				</div>

				<div className="flex flex-wrap items-center gap-3">
					<Button asChild className="rounded-full">
						<a href="#waitlist">
							Reserve a migration slot
							<ArrowRight className="size-4" aria-hidden="true" />
						</a>
					</Button>
					<Button asChild variant="ghost" className="rounded-full text-muted-foreground">
						<Link href="/compare/mailchimp">Mailchimp vs MailMonk</Link>
					</Button>
					<Button asChild variant="ghost" className="rounded-full text-muted-foreground">
						<Link href="/compare/kit">Kit vs MailMonk</Link>
					</Button>
					<Button asChild variant="ghost" className="rounded-full text-muted-foreground">
						<Link href="/appeal">Read our fair-play appeal process</Link>
					</Button>
				</div>
			</section>

			{/* Clear 4-Step Overview for First-Time Visitors */}
			<section id="how-to-send" className="flex flex-col gap-6 scroll-mt-20">
				<div className="flex flex-wrap items-end justify-between gap-4">
					<div className="flex flex-col gap-2">
						<span className="text-xs font-semibold tracking-wider text-brand uppercase">Simple from day one</span>
						<h2 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">How MailMonk works in 4 plain steps</h2>
						<p className="max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
							You do not need an engineering team to run newsletters, automated sequences, or signup forms. Here is the whole flow at a glance.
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

			{/* Guided Dashboard & Workspace Tour */}
			<section id="screenshots" className="flex flex-col gap-5 scroll-mt-20">
				<div className="flex flex-col gap-2">
					<span className="text-xs font-semibold tracking-wider text-brand uppercase">Inside the dashboard</span>
					<h2 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">Take a clear tour around MailMonk</h2>
					<p className="max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
						Switch tabs below to inspect the live Dashboard, Campaigns list, Visual Automations, built-in Website Forms, Admin Console, and REST/MCP developer tools.
					</p>
				</div>
				<LandingShowcase />
			</section>

			{/* Complete Feature Bento Grid */}
			<section id="features" className="flex flex-col gap-6 scroll-mt-20">
				<div className="flex flex-col gap-2">
					<span className="text-xs font-semibold tracking-wider text-brand uppercase">Everything included</span>
					<h2 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">Everything needed to write, automate, and deliver</h2>
					<p className="max-w-2xl text-sm text-pretty text-muted-foreground sm:text-base">
						No hidden feature walls for custom domains, visual automations, embedded forms, segments, or AI agent access.
					</p>
				</div>

				<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
					<article className="flex flex-col justify-between gap-5 rounded-3xl bg-brand p-6 text-brand-foreground shadow-xs md:col-span-2 lg:col-span-1">
						<div className="flex flex-col gap-3">
							<span className="grid size-10 place-items-center rounded-2xl bg-white/20 text-white">
								<ShieldAlert className="size-5" aria-hidden="true" />
							</span>
							<h3 className="font-heading text-lg font-bold tracking-tight">Deliverability First — Built In</h3>
							<p className="text-sm leading-relaxed opacity-90">
								MailMonk automatically pauses risky campaigns if bounce or spam rates spike, tracks global hard bounces, warms new domains gently for Gmail, and monitors DNS health continuously.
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
					<h2 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">Ready to try MailMonk?</h2>
					<p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
						Leave your email below to join our next onboarding wave. If an admin has already approved your address, sign straight in to your dashboard.
					</p>
					<div className="mt-1 flex flex-wrap items-center gap-3">
						<Button asChild variant="outline" className="rounded-full">
							<Link href="/signin">
								<ShieldCheck className="size-4" />
								Sign in to dashboard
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
