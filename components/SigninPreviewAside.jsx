"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, Terminal, TrendingUp } from "lucide-react";
import Mascot from "@/components/Mascot";

const DELIVERABILITY_CHECKS = [
	"SES tenant isolated · Ready",
	"DKIM & DMARC · Verified",
	"Bounce rate · 0.02% healthy",
	"One-click unsubscribe · Enabled",
];

const WARMUP_STAGES = [
	{ day: "Day 1", quota: "250 / day", pct: 34 },
	{ day: "Day 3", quota: "1,200 / day", pct: 58 },
	{ day: "Day 5", quota: "5,000 / day", pct: 78 },
	{ day: "Warmed", quota: "Full throughput", pct: 94 },
];

const AGENT_CALLS = [
	{ method: "POST /v1/campaigns", status: "201" },
	{ method: "mcp: create_form()", status: "200" },
	{ method: "POST /v1/contacts", status: "200" },
	{ method: "mcp: send_test()", status: "200" },
];

const WAVE_BARS = [48, 82, 60, 95, 70, 88, 54];

// Live animated bento stack on /signin right side (Deliverability Guard, Sending Quota warm-up, REST + MCP ticker).
export default function SigninPreviewAside() {
	const [tick, setTick] = useState(0);

	useEffect(() => {
		const timer = setInterval(() => {
			setTick((current) => current + 1);
		}, 2800);
		return () => clearInterval(timer);
	}, []);

	const check = DELIVERABILITY_CHECKS[tick % DELIVERABILITY_CHECKS.length];
	const warmup = WARMUP_STAGES[tick % WARMUP_STAGES.length];
	const agentCall = AGENT_CALLS[tick % AGENT_CALLS.length];

	return (
		<div className="relative flex h-full flex-col justify-center gap-5 p-12 xl:p-16">
			{/* Soft ambient glow behind cards */}
			<div
				aria-hidden="true"
				className="pointer-events-none absolute top-1/2 left-1/2 size-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand/12 blur-3xl"
			/>

			<div className="relative mx-auto flex w-full max-w-md flex-col gap-4">
				<div className="flex justify-center pb-1">
					<Mascot variant="zen" size="lg" className="shadow-float" />
				</div>
				{/* Primary Coral Card: Deliverability Guard */}
				<div
					style={{ "--stagger": 0 }}
					className="animate-enter group relative overflow-hidden rounded-3xl bg-coral-gradient p-6 text-white shadow-float transition-transform duration-300 ease-out hover:-translate-y-0.5"
				>
					<div className="flex items-center justify-between text-xs font-medium text-white/90">
						<span className="inline-flex items-center gap-1.5">
							<ShieldCheck className="size-3.5" aria-hidden="true" />
							Deliverability Guard
						</span>
						<span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 backdrop-blur-xs">
							<span className="relative flex size-2" aria-hidden="true">
								<span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
								<span className="relative inline-flex size-2 rounded-full bg-emerald-300" />
							</span>
							Active
						</span>
					</div>

					<p className="mt-4 font-heading text-2xl font-bold tracking-tight">Honest per-send email marketing</p>
					<p className="mt-1.5 text-sm text-white/85">
						Isolated SES sending, automated list hygiene, and one-click unsubscribe built in.
					</p>

					<div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-black/15 px-3.5 py-2.5 backdrop-blur-xs">
						<div className="flex h-4 items-end gap-1" aria-hidden="true">
							{WAVE_BARS.map((height, index) => (
								<span
									key={index}
									style={{ height: `${height}%`, animationDelay: `${index * 160}ms` }}
									className="animate-pulse-bar w-1 rounded-full bg-white/85"
								/>
							))}
						</div>
						<span key={check} className="animate-fade-in truncate font-mono text-[11px] font-medium text-white/95">
							{check}
						</span>
					</div>
				</div>

				{/* Secondary Row: Quota + REST/MCP */}
				<div className="grid grid-cols-2 gap-4">
					<div
						style={{ "--stagger": 1 }}
						className="animate-enter rounded-3xl bg-card p-5 shadow-border transition-transform duration-300 ease-out hover:-translate-y-0.5"
					>
						<div className="flex items-center justify-between gap-2">
							<span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
								<TrendingUp className="size-3.5 text-brand" aria-hidden="true" />
								Sending Quota
							</span>
							<span key={warmup.day} className="animate-fade-in rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-semibold text-brand tabular-nums">
								{warmup.day}
							</span>
						</div>
						<div className="mt-3 h-2.5 overflow-hidden rounded-full bg-stripe-track">
							<div
								style={{ width: `${warmup.pct}%` }}
								className="bg-coral-stripe animate-stripe-flow h-full rounded-full transition-[width] duration-700 ease-out"
							/>
						</div>
						<div className="mt-2.5 flex items-center justify-between gap-2">
							<p className="text-xs font-semibold text-foreground">Staggered warm-up</p>
							<span key={warmup.quota} className="animate-fade-in text-[11px] font-medium text-muted-foreground tabular-nums">
								{warmup.quota}
							</span>
						</div>
					</div>

					<div
						style={{ "--stagger": 2 }}
						className="animate-enter flex flex-col justify-between rounded-3xl bg-zinc-950 p-5 text-white shadow-border transition-transform duration-300 ease-out hover:-translate-y-0.5"
					>
						<div>
							<div className="flex items-center justify-between gap-2">
								<span className="inline-flex items-center gap-1 text-xs font-medium text-white/70">
									<Terminal className="size-3.5 text-emerald-400" aria-hidden="true" />
									REST + MCP
								</span>
								<span key={agentCall.status} className="animate-fade-in font-mono text-[10px] text-emerald-400 tabular-nums">
									{agentCall.status} OK
								</span>
							</div>
							<p className="mt-3 font-heading text-lg font-bold tracking-tight">AI-Agent Ready</p>
							<p className="mt-0.5 text-xs text-white/70">Draft &amp; schedule safely</p>
						</div>

						<div className="mt-3 flex items-center gap-1.5 rounded-xl bg-white/8 px-2.5 py-1.5 font-mono text-[11px] text-white/90">
							<span className="size-1.5 shrink-0 animate-pulse rounded-full bg-emerald-400" aria-hidden="true" />
							<span key={agentCall.method} className="animate-fade-in truncate">
								{agentCall.method}
							</span>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
