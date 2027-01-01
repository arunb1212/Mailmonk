"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, RotateCcw, StopCircle } from "lucide-react";
import { oneClickCancelAction, requestRefundAction } from "@/app/(account)/billing/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate, formatNumber } from "@/lib/format";
import { calculateProratedRefund } from "@/lib/refund-rules";
import { toast } from "@/lib/toast";

// One-click cancellation (no retention maze) & pro-rated unused credit refund request card (C10).
export default function CardCancelAndRefund({ account, availableCredits = 0, currency = "INR", requests = [] }) {
	const [credits, setCredits] = useState(availableCredits > 0 ? String(availableCredits) : "");
	const [reason, setReason] = useState("");
	const [cancelAt, setCancelAt] = useState(account?.cancelAt ?? null);
	const [isCanceling, startCancel] = useTransition();
	const [isRefunding, startRefund] = useTransition();

	const parsedCredits = Math.max(0, Math.trunc(Number(credits) || 0));
	const estimate = calculateProratedRefund({ unusedCredits: parsedCredits, currency });
	const hasSubscription = Boolean(account?.plan || account?.subscriptionStatus);

	function handleCancel() {
		startCancel(async () => {
			const res = await oneClickCancelAction();
			if (res?.error) return void toast.error(res.error);
			setCancelAt(res.cancelAt ?? new Date().toISOString());
			toast.success(res.alreadyCanceled ? "Renewal is already canceled." : "Renewal canceled. Billing will never resume automatically.");
		});
	}

	function handleRefund(event) {
		event.preventDefault();
		startRefund(async () => {
			const res = await requestRefundAction({ credits: parsedCredits, currency, reason });
			if (res?.error) return void toast.error(res.error);
			toast.success(`Refund request submitted for ${res.estimate.formattedNet}.`);
			setReason("");
		});
	}

	return (
		<section className="grid gap-4 lg:grid-cols-2">
			<div className="flex flex-col justify-between gap-4 rounded-3xl bg-card p-6 shadow-border">
				<div className="flex flex-col gap-1.5">
					<div className="flex items-center justify-between gap-2">
						<h3 className="font-heading text-base font-semibold tracking-tight">One-click cancel</h3>
						{cancelAt && <Badge variant="secondary">Canceled</Badge>}
					</div>
					<p className="text-xs leading-relaxed text-muted-foreground">
						No retention maze and no phone calls. Paused or canceled accounts keep all contacts available for export and never resume billing automatically.
					</p>
				</div>

				{cancelAt ? (
					<div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 px-3 py-2.5 text-xs font-medium text-emerald-800 dark:text-emerald-300">
						<CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
						<span>Scheduled to end {formatDate(cancelAt)}. You will not be charged again.</span>
					</div>
				) : hasSubscription ? (
					<Button type="button" variant="outline" size="sm" onClick={handleCancel} disabled={isCanceling} className="w-fit gap-1.5 rounded-full">
						{isCanceling ? <Loader2 className="size-3.5 animate-spin" /> : <StopCircle className="size-3.5" aria-hidden="true" />}
						Cancel renewal in one click
					</Button>
				) : (
					<p className="rounded-xl bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
						No active recurring subscription — prepaid credits never auto-charge.
					</p>
				)}
			</div>

			<div className="flex flex-col gap-3 rounded-3xl bg-card p-6 shadow-border">
				<div className="flex flex-col gap-1">
					<h3 className="font-heading text-base font-semibold tracking-tight">Pro-rated credit refund</h3>
					<p className="text-xs text-muted-foreground">
						Request a refund of unused prepaid credits anytime ({formatNumber(availableCredits)} available).
					</p>
				</div>
				<form onSubmit={handleRefund} className="flex flex-col gap-2.5">
					<div className="grid gap-2 sm:grid-cols-2">
						<Input
							type="number"
							min="1"
							max={Math.max(1, availableCredits)}
							value={credits}
							onChange={(e) => setCredits(e.target.value)}
							placeholder="Credits to refund"
							aria-label="Credits to refund"
							disabled={availableCredits <= 0}
							className="font-mono text-xs"
						/>
						<div className="flex h-9 items-center justify-between rounded-md border border-border/70 bg-muted/35 px-3 text-xs tabular-nums">
							<span className="text-muted-foreground">Est. refund</span>
							<strong className="font-mono text-foreground">{estimate.formattedNet}</strong>
						</div>
					</div>
					<Input
						value={reason}
						onChange={(e) => setReason(e.target.value)}
						placeholder="Short reason for refund"
						aria-label="Refund reason"
						disabled={availableCredits <= 0}
						required
						className="text-xs"
					/>
					<Button
						type="submit"
						size="sm"
						variant="outline"
						disabled={isRefunding || availableCredits <= 0 || parsedCredits <= 0 || parsedCredits > availableCredits}
						className="w-fit gap-1.5 rounded-full"
					>
						{isRefunding ? <Loader2 className="size-3.5 animate-spin" /> : <RotateCcw className="size-3.5" aria-hidden="true" />}
						Request refund
					</Button>
				</form>

				{requests.length > 0 && (
					<ul className="divide-y divide-border/60 rounded-xl border border-border/60 text-xs">
						{requests.slice(0, 3).map((item) => (
							<li key={String(item._id)} className="flex items-center justify-between gap-2 px-3 py-1.5">
								<span className="tabular-nums">
									{formatNumber(item.credits)} credits ({item.status})
								</span>
								<span className="text-[11px] text-muted-foreground">{formatDate(item.createdAt)}</span>
							</li>
						))}
					</ul>
				)}
			</div>
		</section>
	);
}
