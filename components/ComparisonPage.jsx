import Link from "next/link";
import { ArrowLeftRight, ArrowRight, CheckCircle2, HelpCircle, ShieldCheck, XCircle } from "lucide-react";
import PriceCalculator from "@/components/PriceCalculator";
import { Button } from "@/components/ui/button";

// Reusable SEO comparison page component for competitor switching traffic (e.g. /compare/mailchimp, /compare/kit).
export default function ComparisonPage({
	competitorName,
	badge,
	headline,
	subheadline,
	verdictSummary,
	rows,
	whenToChooseMailMonk,
	whenToKeepCompetitor,
	migrationSteps,
	faqs,
}) {
	return (
		<main className="mx-auto flex w-full max-w-5xl flex-col gap-12 px-4 pt-10 pb-20 sm:px-6 lg:px-8">
			{/* Hero */}
			<section className="flex flex-col gap-5">
				<span className="inline-flex w-fit items-center gap-2 rounded-full bg-card px-3.5 py-1.5 text-xs font-medium text-foreground shadow-border">
					<ArrowLeftRight className="size-3.5 text-brand" aria-hidden="true" />
					{badge}
				</span>
				<h1 className="font-heading text-3xl leading-[1.1] font-bold tracking-tight text-balance sm:text-5xl">
					{headline}
				</h1>
				<p className="max-w-3xl text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">
					{subheadline}
				</p>
				<div className="rounded-2xl border border-brand/25 bg-brand/5 p-5 text-sm leading-relaxed text-foreground">
					<strong className="font-heading font-semibold">Quick verdict: </strong>
					{verdictSummary}
				</div>
				<div className="flex flex-wrap items-center gap-3">
					<Button asChild size="lg" className="rounded-full">
						<Link href="/#waitlist">
							Switch to MailMonk
							<ArrowRight className="size-4" aria-hidden="true" />
						</Link>
					</Button>
					<Button asChild variant="outline" size="lg" className="rounded-full">
						<Link href="/pricing">Try pricing calculator</Link>
					</Button>
				</div>
			</section>

			{/* Side-by-side matrix */}
			<section className="flex flex-col gap-4">
				<h2 className="font-heading text-2xl font-bold tracking-tight">
					MailMonk vs {competitorName}: Side-by-Side
				</h2>
				<div className="overflow-x-auto rounded-3xl bg-card shadow-border">
					<table className="w-full min-w-[600px] text-left text-sm">
						<thead className="border-b border-border/70 bg-muted/40 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
							<tr>
								<th className="px-5 py-3.5">Feature / Policy</th>
								<th className="px-5 py-3.5">{competitorName}</th>
								<th className="px-5 py-3.5 text-brand">MailMonk</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-border/60">
							{rows.map(({ label, competitor, mailmonk }) => (
								<tr key={label}>
									<td className="px-5 py-3.5 font-medium text-foreground">{label}</td>
									<td className="px-5 py-3.5 text-muted-foreground">{competitor}</td>
									<td className="px-5 py-3.5 font-medium text-foreground">{mailmonk}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
				<p className="text-xs text-muted-foreground">
					Competitor details reflect publicly reported 2026 terms and community benchmarks. Always verify current pricing on the vendor&apos;s site before switching.
				</p>
			</section>

			{/* Honest fit comparison */}
			<section className="grid gap-4 md:grid-cols-2">
				<div className="flex flex-col gap-3 rounded-3xl border border-brand/25 bg-brand/5 p-6">
					<h2 className="font-heading text-lg font-bold tracking-tight">Switch to MailMonk if…</h2>
					<ul className="flex flex-col gap-2.5 text-sm text-foreground/90">
						{whenToChooseMailMonk.map((item) => (
							<li key={item} className="flex items-start gap-2.5">
								<CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
								<span>{item}</span>
							</li>
						))}
					</ul>
				</div>

				<div className="flex flex-col gap-3 rounded-3xl bg-card p-6 shadow-border">
					<h2 className="font-heading text-lg font-bold tracking-tight">Stay on {competitorName} if…</h2>
					<ul className="flex flex-col gap-2.5 text-sm text-muted-foreground">
						{whenToKeepCompetitor.map((item) => (
							<li key={item} className="flex items-start gap-2.5">
								<XCircle className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
								<span>{item}</span>
							</li>
						))}
					</ul>
				</div>
			</section>

			{/* Migration steps */}
			<section className="flex flex-col gap-4 rounded-3xl bg-card p-6 shadow-border sm:p-8">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<h2 className="font-heading text-xl font-bold tracking-tight">
						How to migrate from {competitorName} without hurting deliverability
					</h2>
					<Button asChild variant="outline" size="sm" className="rounded-full">
						<Link href="/help/importing-contacts">Full import guide</Link>
					</Button>
				</div>
				<ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
					{migrationSteps.map(({ step, title, text }) => (
						<li key={step} className="rounded-2xl border border-border/70 bg-secondary/40 p-4">
							<span className="font-mono text-xs font-semibold text-brand">{step}</span>
							<p className="mt-1 font-heading text-sm font-semibold">{title}</p>
							<p className="mt-1 text-xs leading-relaxed text-muted-foreground">{text}</p>
						</li>
					))}
				</ol>
			</section>

			{/* Calculator */}
			<section className="flex flex-col gap-4">
				<h2 className="font-heading text-2xl font-bold tracking-tight">Estimate your MailMonk cost</h2>
				<PriceCalculator />
			</section>

			{/* FAQs */}
			<section className="flex flex-col gap-4">
				<h2 className="font-heading text-2xl font-bold tracking-tight">Frequently asked questions</h2>
				<div className="grid gap-3 md:grid-cols-2">
					{faqs.map(({ q, a }) => (
						<article key={q} className="rounded-2xl bg-card p-5 shadow-border">
							<h3 className="flex items-start gap-2 font-heading text-sm font-semibold">
								<HelpCircle className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
								{q}
							</h3>
							<p className="mt-2 text-sm leading-relaxed text-muted-foreground">{a}</p>
						</article>
					))}
				</div>
			</section>

			{/* Bottom CTA */}
			<section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-card p-6 shadow-float sm:p-8">
				<div className="flex flex-col gap-1">
					<p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand">
						<ShieldCheck className="size-3.5" aria-hidden="true" />
						Open-source AGPL-3.0 · Fair-play policies
					</p>
					<h2 className="font-heading text-xl font-bold tracking-tight">Ready for predictable email bills?</h2>
					<p className="text-sm text-muted-foreground">Join the beta waitlist or check our fair-play appeal terms.</p>
				</div>
				<div className="flex flex-wrap gap-2.5">
					<Button asChild className="rounded-full">
						<Link href="/#waitlist">Join waitlist</Link>
					</Button>
					<Button asChild variant="outline" className="rounded-full">
						<Link href="/appeal">Fair-play policy</Link>
					</Button>
				</div>
			</section>
		</main>
	);
}
