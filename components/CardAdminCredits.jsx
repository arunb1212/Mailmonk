"use client";

import { useState, useTransition } from "react";
import { Loader2, PlusCircle, Wallet } from "lucide-react";
import { addCreditEntryAction } from "@/app/admin/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { estimateCampaignCost } from "@/lib/credit-rules";
import { formatDate, formatNumber } from "@/lib/format";
import { toast } from "@/lib/toast";

// Admin panel to record manual beta top-ups, goodwill adjustments, or refunds into the append-only credit ledger (C4).
export default function CardAdminCredits({ balances = [] }) {
	const [accountId, setAccountId] = useState("");
	const [mode, setMode] = useState("TOPUP");
	const [credits, setCredits] = useState("10000");
	const [currency, setCurrency] = useState("INR");
	const [referenceId, setReferenceId] = useState("");
	const [reason, setReason] = useState("");
	const [isPending, startTransition] = useTransition();

	const parsedCredits = Math.trunc(Number(credits) || 0);
	const preview = estimateCampaignCost({ emailCount: Math.abs(parsedCredits), currency });

	function submit(event) {
		event.preventDefault();
		startTransition(async () => {
			const res = await addCreditEntryAction({
				accountId,
				mode,
				credits: parsedCredits,
				currency,
				referenceId: referenceId.trim() || undefined,
				reason: reason.trim(),
			});
			if (res?.error) return void toast.error(res.error);
			toast.success(res.duplicate ? "Duplicate reference ignored (idempotent)" : `Recorded ${mode} of ${formatNumber(Math.abs(parsedCredits))} credits`);
			setReason("");
			setReferenceId("");
		});
	}

	return (
		<div className="flex flex-col gap-4 rounded-xl bg-card p-4 shadow-border">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<div className="flex flex-col gap-0.5">
					<p className="flex items-center gap-1.5 text-sm font-medium">
						<Wallet className="size-4 text-brand" aria-hidden="true" />
						Prepaid credit ledger
					</p>
					<p className="text-xs text-muted-foreground">
						Provider-agnostic append-only passbook (manual UPI/bank top-ups, goodwill adjustments, and refunds).
					</p>
				</div>
				<Badge variant="secondary" className="tabular-nums">
					{balances.length} {balances.length === 1 ? "wallet" : "wallets"}
				</Badge>
			</div>

			<form onSubmit={submit} className="grid gap-2.5 rounded-lg border border-border/70 bg-muted/25 p-3 sm:grid-cols-3">
				<Input
					value={accountId}
					onChange={(e) => setAccountId(e.target.value)}
					placeholder="Account ID"
					aria-label="Account ID"
					required
					className="bg-background font-mono text-xs"
				/>
				<select
					value={mode}
					onChange={(e) => setMode(e.target.value)}
					aria-label="Ledger entry type"
					className="h-9 rounded-md border border-input bg-background px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
				>
					<option value="TOPUP">Top-up (+ credits)</option>
					<option value="ADJUSTMENT">Adjustment (+ or - credits)</option>
					<option value="REFUND">Refund (- credits)</option>
				</select>
				<select
					value={currency}
					onChange={(e) => setCurrency(e.target.value)}
					aria-label="Currency"
					className="h-9 rounded-md border border-input bg-background px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
				>
					<option value="INR">INR (₹)</option>
					<option value="USD">USD ($)</option>
				</select>
				<Input
					type="number"
					step="1"
					value={credits}
					onChange={(e) => setCredits(e.target.value)}
					placeholder="Credits (e.g. 10000)"
					aria-label="Credits"
					required
					className="bg-background font-mono text-xs"
				/>
				<Input
					value={referenceId}
					onChange={(e) => setReferenceId(e.target.value)}
					placeholder="Payment / invoice ref (optional)"
					aria-label="Reference ID"
					className="bg-background font-mono text-xs"
				/>
				<Input
					value={reason}
					onChange={(e) => setReason(e.target.value)}
					placeholder="Reason (required for adjust/refund)"
					aria-label="Reason"
					required={mode !== "TOPUP"}
					className="bg-background text-xs"
				/>
				<div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-3">
					<span className="text-xs text-muted-foreground tabular-nums">
						Value preview: <strong className="text-foreground">{preview.formattedAmount}</strong> ({preview.formattedRate})
					</span>
					<Button type="submit" size="sm" disabled={isPending || parsedCredits === 0}>
						{isPending ? <Loader2 className="size-3.5 animate-spin" /> : <PlusCircle className="size-3.5" />}
						Record ledger entry
					</Button>
				</div>
			</form>

			{balances.length > 0 ? (
				<ul className="divide-y divide-border/70 rounded-lg border border-border/70">
					{balances.map((item) => (
						<li key={item.accountId} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
							<div className="flex flex-wrap items-center gap-2">
								<span className="font-mono font-medium">{item.accountId}</span>
								<Badge variant={item.isLowBalance ? "outline" : "secondary"} className="text-[10px]">
									{item.entries} {item.entries === 1 ? "entry" : "entries"}
								</Badge>
							</div>
							<div className="flex items-center gap-3 tabular-nums">
								<span className="font-mono font-semibold">{formatNumber(item.balanceCredits)} cr</span>
								<span className="text-muted-foreground">{item.formattedBalance}</span>
								<span className="text-[11px] text-muted-foreground">{formatDate(item.lastAt)}</span>
							</div>
						</li>
					))}
				</ul>
			) : (
				<p className="rounded-lg bg-muted/35 px-3 py-4 text-center text-xs text-muted-foreground">
					No credit ledger entries yet.
				</p>
			)}
		</div>
	);
}
