"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/format";
import {
	CALCULATOR_STEP,
	CURRENCIES,
	MAX_CALCULATOR_EMAILS,
	MIN_CALCULATOR_EMAILS,
	VOLUME_PRESETS,
	calculateEmailCost,
} from "@/lib/pricing-rates";
import { cn } from "@/lib/utils";

// Interactive monthly send-volume calculator backed by lib/pricing-rates.js (C3).
export default function PriceCalculator() {
	const [currency, setCurrency] = useState("INR");
	const [monthlyEmails, setMonthlyEmails] = useState(50_000);
	const quote = calculateEmailCost(monthlyEmails, currency);

	return (
		<div className="grid gap-6 lg:grid-cols-12">
			<div className="flex flex-col justify-between gap-6 rounded-3xl bg-card p-6 shadow-border sm:p-8 lg:col-span-7">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<div>
						<h2 className="font-heading text-lg font-semibold tracking-tight">Monthly sending estimate</h2>
						<p className="text-xs text-muted-foreground">Drag the slider or select a volume preset.</p>
					</div>
					<div role="group" aria-label="Currency" className="inline-flex rounded-full bg-secondary p-1">
						{Object.values(CURRENCIES).map((item) => {
							const active = item.code === currency;
							return (
								<button
									key={item.code}
									type="button"
									onClick={() => setCurrency(item.code)}
									aria-pressed={active}
									className={cn(
										"rounded-full px-3.5 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/30",
										active ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"
									)}
								>
									{item.label}
								</button>
							);
						})}
					</div>
				</div>

				<div className="flex flex-col gap-4">
					<div className="flex items-baseline justify-between gap-2">
						<label htmlFor="pricing-volume-slider" className="text-sm font-medium text-muted-foreground">
							Emails sent per month
						</label>
						<span className="font-heading text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
							{formatNumber(quote.monthlyEmails)}
						</span>
					</div>
					<input
						id="pricing-volume-slider"
						type="range"
						min={MIN_CALCULATOR_EMAILS}
						max={MAX_CALCULATOR_EMAILS}
						step={CALCULATOR_STEP}
						value={monthlyEmails}
						onChange={(event) => setMonthlyEmails(Number(event.target.value))}
						className="h-2 w-full cursor-pointer appearance-none rounded-full bg-secondary accent-brand"
					/>
					<div className="flex flex-wrap gap-1.5">
						{VOLUME_PRESETS.map((preset) => (
							<button
								key={preset}
								type="button"
								onClick={() => setMonthlyEmails(preset)}
								className={cn(
									"rounded-full border px-3 py-1 text-xs font-medium tabular-nums transition-colors",
									monthlyEmails === preset
										? "border-primary bg-primary text-primary-foreground"
										: "border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground"
								)}
							>
								{preset >= 1_000_000 ? "1M" : `${preset / 1000}k`}
							</button>
						))}
					</div>
				</div>

				<div className="flex flex-wrap items-center gap-2 rounded-2xl bg-secondary/60 px-4 py-3 text-xs text-muted-foreground">
					<CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
					<span>
						<strong className="font-semibold text-foreground">Unsubscribed contacts are never billed.</strong> Pay only for accepted sends—never per stored list size.
					</span>
				</div>
			</div>

			<div className="flex flex-col justify-between gap-6 rounded-3xl bg-brand p-6 text-brand-foreground shadow-xs sm:p-8 lg:col-span-5">
				<div className="flex flex-col gap-2">
					<span className="w-fit rounded-full bg-white/20 px-3 py-1 text-xs font-medium">Pay-as-you-go preview</span>
					<div className="mt-2 flex items-baseline gap-2">
						<span className="font-heading text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">{quote.formattedTotal}</span>
						<span className="text-sm opacity-85">/ month est.</span>
					</div>
					<p className="text-sm opacity-90">
						{quote.formattedRate} per 1,000 emails · {formatNumber(quote.monthlyEmails)} accepted sends
					</p>
				</div>

				<ul className="flex flex-col gap-2.5 text-sm opacity-95">
					<li className="flex items-center gap-2">
						<CheckCircle2 className="size-4 shrink-0" />
						Unlimited stored &amp; unsubscribed contacts
					</li>
					<li className="flex items-center gap-2">
						<CheckCircle2 className="size-4 shrink-0" />
						Custom domains, DKIM/DMARC monitoring &amp; segments
					</li>
					<li className="flex items-center gap-2">
						<CheckCircle2 className="size-4 shrink-0" />
						REST API, webhooks &amp; MCP agent tools included
					</li>
					<li className="flex items-center gap-2">
						<CheckCircle2 className="size-4 shrink-0" />
						Free during invite-only beta onboarding
					</li>
				</ul>

				<Button asChild size="lg" className="h-11 rounded-full bg-white text-neutral-950 hover:bg-white/90">
					<Link href="/#waitlist">
						Request beta invite
						<ArrowRight className="size-4" />
					</Link>
				</Button>
			</div>
		</div>
	);
}
