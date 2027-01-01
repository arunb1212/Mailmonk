"use client";

import { useId, useState } from "react";
import { useFormStatus } from "react-dom";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// plans: display-ready values from lib/pricing.js, in plan order, with a price for each billing period.
// current: the account's plan, and its interval when a paid subscription bills it: only that billing period is marked.
// action: with a paid subscription, the server action that switches to the plan and period picked. Without it, the
// button subscribes through Checkout.
// children: under the button. The Subscribe link isn't a <Link>: a prefetch would open a Checkout session.
export default function SliderPricing({ plans, freeMonths, initialIndex = 0, initialPeriod = "month", current, action, children }) {
	const id = useId();
	const [index, setIndex] = useState(initialIndex);
	const [period, setPeriod] = useState(initialPeriod);
	const plan = plans[index];
	const price = plan.prices[period];
	const isYearly = period === "year";
	const lastIndex = plans.length - 1;
	const barWidth = (100 - lastIndex * BAR_GAP) / plans.length;
	const step = barWidth + BAR_GAP;
	const currentIndex = plans.findIndex((stop) => stop.id === current?.plan && (!current.interval || current.interval === period));
	const isCurrent = index === currentIndex;

	return (
		<div className="overflow-hidden rounded-3xl bg-card shadow-border">
			<div className="h-1 w-full bg-coral-gradient" aria-hidden="true" />
			<div className="grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
				<div className="@container flex flex-col p-6 sm:p-9">
					<div className="flex flex-col-reverse items-start gap-6 @sm:flex-row @sm:flex-wrap @sm:items-center @sm:justify-between @sm:gap-4">
						<label htmlFor={`${id}-emails`} className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
							<span className="size-2 rounded-full bg-brand" aria-hidden="true" />
							Monthly send allowance
						</label>
						<fieldset className="inline-flex items-center gap-1 rounded-full bg-secondary p-1">
							<legend className="sr-only">Billing</legend>
							{PERIODS.map(({ value, label }) => (
								<label
									key={value}
									className="flex h-8 cursor-pointer items-center gap-2 rounded-full px-3.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-[color,background-color,box-shadow] duration-150 select-none hover:text-foreground has-checked:bg-card has-checked:text-foreground has-checked:shadow-2xs has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
								>
									<input
										type="radio"
										name={`${id}-period`}
										value={value}
										checked={period === value}
										onChange={() => setPeriod(value)}
										className="sr-only"
									/>
									{label}
									{value === "year" && (
										<span className="rounded-full bg-brand/12 px-2 py-0.5 text-[11px] font-semibold text-brand">
											{freeMonths} months free
										</span>
									)}
								</label>
							))}
						</fieldset>
					</div>

					<p className="mt-4 font-heading text-5xl leading-none font-bold tracking-[-0.03em] tabular-nums @sm:mt-7 sm:text-6xl">
						{plan.emails}
						<span className="ml-2 text-lg font-medium tracking-normal text-muted-foreground">emails/mo</span>
					</p>
					<p className="mt-2.5 text-sm text-muted-foreground tabular-nums">
						Up to <span className="font-semibold text-foreground">{plan.subscribers}</span> active subscribers · Unsubscribed contacts stay free
					</p>

					<div className="mt-5 flex flex-wrap gap-1.5">
						{plans.map((stop, stopIndex) => {
							const active = stopIndex === index;
							const currentTier = stopIndex === currentIndex;
							return (
								<button
									key={stop.id}
									type="button"
									onClick={() => setIndex(stopIndex)}
									className={cn(
										"inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
										active
											? "border-brand bg-brand text-brand-foreground"
											: "border-border/70 bg-secondary/45 text-muted-foreground hover:border-brand/40 hover:text-foreground"
									)}
								>
									{stop.name}
									{currentTier && <span className={cn("size-1.5 rounded-full", active ? "bg-brand-foreground" : "bg-brand")} />}
								</button>
							);
						})}
					</div>

					<div className="mt-auto pt-8">
						<div aria-hidden="true" className="relative h-32 sm:h-36">
							{plans.map((stop, stopIndex) => (
								<button
									key={stop.id}
									type="button"
									tabIndex={-1}
									onClick={() => setIndex(stopIndex)}
									style={{ left: `${stopIndex * step}%`, width: `${barWidth}%`, height: `${Math.max(stop.bar, 0.28) * 100}%` }}
									className={cn(
										"absolute bottom-0 flex justify-center rounded-t-xl pt-2 text-[10px] font-semibold tracking-tight tabular-nums transition-all duration-200 @2xs:text-[11px] @sm:text-xs @sm:tracking-normal",
										stopIndex === index
											? "bg-coral-gradient text-brand-foreground shadow-sm"
											: "bg-secondary text-muted-foreground hover:bg-brand/15 hover:text-foreground"
									)}
								>
									{stop.prices[period].price}
									{stopIndex === currentIndex && (
										<span className="absolute bottom-full mb-1.5 text-[11px] font-semibold text-brand">Current</span>
									)}
								</button>
							))}
						</div>
						<input
							id={`${id}-emails`}
							type="range"
							min={0}
							max={lastIndex}
							step={1}
							value={index}
							onChange={(event) => setIndex(Number(event.target.value))}
							aria-valuetext={`${plan.emails} emails a month, the MailMonk ${plan.name} plan${isCurrent ? ", your current plan" : ""}`}
							style={{ "--ratio": index / lastIndex, marginLeft: `calc(${barWidth / 2}% - 0.875rem)`, width: `calc(${100 - barWidth}% + 1.75rem)` }}
							className="slider-plans mt-3"
						/>
						<div className="relative mt-2 h-8">
							{plans.map((stop, stopIndex) => (
								<button
									key={stop.id}
									type="button"
									tabIndex={-1}
									aria-label={`${stop.emails} emails a month`}
									onClick={() => setIndex(stopIndex)}
									style={{ left: `${barWidth / 2 + stopIndex * step}%` }}
									className={cn(
										"absolute top-0 flex h-8 -translate-x-1/2 items-center rounded-md px-1.5 text-xs font-medium tabular-nums transition-colors duration-150",
										stopIndex === index ? "font-semibold text-brand" : "text-muted-foreground hover:text-foreground"
									)}
								>
									{stop.emailsShort}
								</button>
							))}
						</div>
					</div>
				</div>

				<div className="flex flex-col border-t border-border/70 bg-secondary/45 p-6 sm:p-9 lg:border-t-0 lg:border-l">
					<div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
						<p className="flex items-center gap-2 font-heading text-sm font-semibold text-foreground">
							MailMonk {plan.name}
							{isCurrent && <span className="rounded-full bg-brand/12 px-2 py-0.5 text-[11px] whitespace-nowrap text-brand">Current plan</span>}
						</p>
						<p className="rounded-full bg-card px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-muted-foreground shadow-2xs tabular-nums">
							{price.perThousand} per 1,000 emails
						</p>
					</div>
					<p className="mt-3 flex items-baseline gap-1.5 tabular-nums">
						<span className="font-heading text-5xl font-bold tracking-tight">{price.price}</span>
						<span className="text-muted-foreground">/{isYearly ? "year" : "month"}</span>
					</p>
					<p className="mt-1.5 h-5 text-sm text-muted-foreground tabular-nums">
						{isYearly ? `${price.monthly} a month, billed yearly` : "Billed monthly · Cancel anytime"}
					</p>
					<div className="mt-6 border-t border-border/70 pt-6">
						<p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Included in MailMonk {plan.name}</p>
						<ul className="mt-3 grid grid-cols-1 gap-2 text-[13px] @xs:grid-cols-2 sm:grid-cols-2">
							{INCLUDED.map((label) => (
								<li key={label} className="flex items-center gap-2">
									<Check className="size-3.5 shrink-0 text-brand" strokeWidth={2.5} />
									{label}
								</li>
							))}
						</ul>
					</div>
					<div className="mt-auto pt-8">
						{action ? (
							<form action={action}>
								<input type="hidden" name="plan" value={plan.id} />
								<input type="hidden" name="interval" value={period} />
								<ButtonSwitch isCurrent={isCurrent} planName={plan.name} />
							</form>
						) : (
							<Button asChild size="lg" className="h-11 w-full rounded-full bg-brand text-[15px] font-semibold text-brand-foreground hover:bg-brand-deep">
								<a href={price.href} rel="nofollow" data-goal="checkout_started" data-goal-plan={plan.id} data-goal-interval={period}>
									Subscribe to {plan.name}
									<ArrowRight data-icon="inline-end" />
								</a>
							</Button>
						)}
						<p className="mt-3 text-center text-xs text-muted-foreground">Cards, UPI, Apple Pay &amp; local methods · Switch or cancel anytime</p>
						{children}
					</div>
				</div>
			</div>
		</div>
	);
}

function ButtonSwitch({ isCurrent, planName }) {
	const { pending } = useFormStatus();

	return (
		<Button
			type="submit"
			size="lg"
			variant={isCurrent ? "outline" : "default"}
			disabled={isCurrent || pending}
			className={cn(
				"h-11 w-full rounded-full text-[15px] font-semibold",
				!isCurrent && "bg-brand text-brand-foreground hover:bg-brand-deep"
			)}
		>
			{isCurrent ? "Current plan" : `Switch to ${planName}`}
			{!isCurrent && (pending ? <Loader2 data-icon="inline-end" className="animate-spin" /> : <ArrowRight data-icon="inline-end" />)}
		</Button>
	);
}

// In % of the width. The range input spans from the first bar's center to the last one's, its thumb (1.75rem)
// overhanging by half at each end, so each stop lands in the middle of a bar.
const BAR_GAP = 4;

const PERIODS = [
	{ value: "month", label: "Monthly" },
	{ value: "year", label: "Yearly" },
];

const INCLUDED = [
	"Campaigns & starter templates",
	"Visual drip automations",
	"Custom domains & DNS checks",
	"Embeddable signup & web forms",
	"CSV & list imports",
	"REST API & AI MCP server",
	"Published web archive",
	"Pre-send link & spam checks",
	"Open & click analytics",
	"Team seats & list hygiene",
];
