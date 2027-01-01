"use client";

import { useState, useTransition } from "react";
import { AlertTriangle, CheckCircle2, Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import { transitionEnforcementAction } from "@/app/admin/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { IMMEDIATE_PAUSE_REASONS, IMMEDIATE_REASON_LABELS, STATE_LABELS } from "@/lib/enforcement-rules";
import { formatDate } from "@/lib/format";
import { toast } from "@/lib/toast";

const BADGE_STYLE = {
	warned: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
	paused: "bg-orange-500/15 text-orange-800 dark:text-orange-300",
	suspended: "bg-destructive/15 text-destructive",
	reinstated: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300",
	active: "bg-secondary text-muted-foreground",
};

// Admin panel for the fair-play enforcement ladder (C7): WARN (72h) -> PAUSE -> SUSPEND (30d export) -> REINSTATE.
export default function CardAdminEnforcement({ cases = [] }) {
	const [accountId, setAccountId] = useState("");
	const [toState, setToState] = useState("warned");
	const [reason, setReason] = useState("");
	const [evidence, setEvidence] = useState("");
	const [fixSteps, setFixSteps] = useState("");
	const [immediate, setImmediate] = useState(false);
	const [immediateReason, setImmediateReason] = useState(IMMEDIATE_PAUSE_REASONS[0]);
	const [isPending, startTransition] = useTransition();

	function submit(event) {
		event.preventDefault();
		startTransition(async () => {
			const res = await transitionEnforcementAction({
				accountId,
				toState,
				reason,
				evidence,
				fixSteps,
				immediate: toState === "paused" && immediate,
				immediateReason: toState === "paused" && immediate ? immediateReason : null,
			});
			if (res?.error) return void toast.error(res.error);
			toast.success(
				`Account moved to ${STATE_LABELS[toState] ?? toState}${res.emailSent ? " — owner notified with export & appeal links" : ""}`
			);
			setReason("");
			setEvidence("");
			setFixSteps("");
			setImmediate(false);
		});
	}

	function quickTransition(item, nextState) {
		startTransition(async () => {
			const res = await transitionEnforcementAction({
				accountId: item.accountId,
				toState: nextState,
				reason: nextState === "reinstated" ? "Issue resolved after review" : item.reason || "Unresolved enforcement case",
				evidence: item.evidence || "",
				fixSteps: item.fixSteps || "",
			});
			if (res?.error) return void toast.error(res.error);
			toast.success(`Moved ${item.accountId} → ${STATE_LABELS[nextState] ?? nextState}`);
		});
	}

	return (
		<div className="flex flex-col gap-4 rounded-xl bg-card p-4 shadow-border">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<div className="flex flex-col gap-0.5">
					<p className="flex items-center gap-1.5 text-sm font-medium">
						<ShieldAlert className="size-4 text-brand" aria-hidden="true" />
						Fair-play enforcement ladder
					</p>
					<p className="text-xs text-muted-foreground">
						Warn first (72h deadline), keep CSV export open in every state, and send plain-language evidence with a no-login appeal link.
					</p>
				</div>
				<Badge variant="secondary" className="tabular-nums">
					{cases.length} {cases.length === 1 ? "case" : "cases"}
				</Badge>
			</div>

			<form onSubmit={submit} className="grid gap-2.5 rounded-lg border border-border/70 bg-muted/25 p-3 sm:grid-cols-2">
				<Input
					value={accountId}
					onChange={(e) => setAccountId(e.target.value)}
					placeholder="Account ID"
					aria-label="Account ID"
					required
					className="bg-background font-mono text-xs"
				/>
				<select
					value={toState}
					onChange={(e) => setToState(e.target.value)}
					aria-label="Target enforcement state"
					className="h-9 rounded-md border border-input bg-background px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
				>
					<option value="warned">Warn (72h deadline, sending stays on)</option>
					<option value="paused">Pause (stops sending, export stays open)</option>
					<option value="suspended">Suspend (30-day export + human appeal)</option>
					<option value="reinstated">Reinstate (resume sending)</option>
				</select>
				<Input
					value={reason}
					onChange={(e) => setReason(e.target.value)}
					placeholder="Plain-language issue (shown to customer)"
					aria-label="Plain-language reason"
					required={toState !== "reinstated"}
					className="bg-background text-xs sm:col-span-2"
				/>
				<Input
					value={evidence}
					onChange={(e) => setEvidence(e.target.value)}
					placeholder="Evidence (e.g., Hard bounce rate 3.6% on 'Launch')"
					aria-label="Evidence"
					className="bg-background text-xs"
				/>
				<Input
					value={fixSteps}
					onChange={(e) => setFixSteps(e.target.value)}
					placeholder="How to fix (e.g., Clean inactive rows & confirm opt-in)"
					aria-label="How to fix"
					className="bg-background text-xs"
				/>
				{toState === "paused" && (
					<div className="flex flex-wrap items-center gap-3 sm:col-span-2">
						<label className="flex items-center gap-2 text-xs text-muted-foreground">
							<input
								type="checkbox"
								checked={immediate}
								onChange={(e) => setImmediate(e.target.checked)}
								className="size-3.5 accent-foreground"
							/>
							Immediate abuse exception (skip 72h warn)
						</label>
						{immediate && (
							<select
								value={immediateReason}
								onChange={(e) => setImmediateReason(e.target.value)}
								aria-label="Immediate pause reason"
								className="h-8 rounded-md border border-input bg-background px-2 text-xs"
							>
								{IMMEDIATE_PAUSE_REASONS.map((key) => (
									<option key={key} value={key}>
										{IMMEDIATE_REASON_LABELS[key]}
									</option>
								))}
							</select>
						)}
					</div>
				)}
				<div className="flex justify-end sm:col-span-2">
					<Button type="submit" size="sm" disabled={isPending}>
						{isPending ? <Loader2 className="size-3.5 animate-spin" /> : <ShieldCheck className="size-3.5" />}
						Apply &amp; notify owner
					</Button>
				</div>
			</form>

			{cases.length > 0 ? (
				<ul className="divide-y divide-border/70 rounded-lg border border-border/70">
					{cases.map((item) => (
						<li key={item.accountId} className="flex flex-wrap items-start justify-between gap-3 px-3 py-2.5 text-xs">
							<div className="min-w-0 flex-1 space-y-1">
								<div className="flex flex-wrap items-center gap-2">
									<span className="font-mono font-medium">{item.accountId}</span>
									<span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${BADGE_STYLE[item.state] ?? BADGE_STYLE.active}`}>
										{STATE_LABELS[item.state] ?? item.state}
									</span>
									{item.deadlineAt && item.state === "warned" && (
										<span className="inline-flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-400">
											<AlertTriangle className="size-3" aria-hidden="true" />
											Due {formatDate(item.deadlineAt)}
										</span>
									)}
									{item.exportUntil && item.state === "suspended" && (
										<span className="text-[11px] text-muted-foreground">Export open until {formatDate(item.exportUntil)}</span>
									)}
								</div>
								{item.reason && <p className="text-pretty text-muted-foreground">{item.reason}</p>}
								{item.evidence && <p className="text-[11px] text-muted-foreground">Evidence: {item.evidence}</p>}
							</div>
							<div className="flex shrink-0 flex-wrap items-center gap-1.5">
								{item.state === "warned" && (
									<Button type="button" size="xs" variant="outline" disabled={isPending} onClick={() => quickTransition(item, "paused")}>
										Pause
									</Button>
								)}
								{(item.state === "warned" || item.state === "paused") && (
									<Button type="button" size="xs" variant="outline" disabled={isPending} onClick={() => quickTransition(item, "suspended")}>
										Suspend
									</Button>
								)}
								{(item.state === "warned" || item.state === "paused" || item.state === "suspended") && (
									<Button type="button" size="xs" disabled={isPending} onClick={() => quickTransition(item, "reinstated")}>
										<CheckCircle2 className="size-3" aria-hidden="true" />
										Reinstate
									</Button>
								)}
							</div>
						</li>
					))}
				</ul>
			) : (
				<p className="rounded-lg bg-muted/35 px-3 py-4 text-center text-xs text-muted-foreground">
					No active warnings, pauses, or suspensions.
				</p>
			)}
		</div>
	);
}
