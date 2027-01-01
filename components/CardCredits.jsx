import { AlertTriangle, ShieldCheck, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

const TYPE_LABEL = {
	TOPUP: "Top-up",
	HOLD: "Reserved",
	USAGE: "Emails sent",
	RELEASE: "Hold released",
	REFUND: "Refund",
	ADJUSTMENT: "Adjustment",
	EXPIRY: "Expired",
};

// User-facing prepaid credits & immutable passbook card for /billing (C4).
export default function CardCredits({ summary }) {
	if (!summary) return null;
	const entries = summary.recentEntries ?? [];
	const hasActivity = entries.length > 0 || summary.balanceCredits !== 0;

	return (
		<section className="flex flex-col gap-4 rounded-3xl bg-card p-6 shadow-border animate-enter">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div className="flex items-center gap-3">
					<span className="grid size-10 place-items-center rounded-2xl bg-secondary text-foreground">
						<Wallet className="size-4.5" aria-hidden="true" />
					</span>
					<div>
						<h2 className="font-heading text-base font-semibold tracking-tight">Prepaid credits</h2>
						<p className="text-xs text-muted-foreground">1 credit = 1 accepted send. Unsubscribed and failed sends cost 0.</p>
					</div>
				</div>
				<Badge variant="secondary" className="gap-1.5 text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
					<ShieldCheck className="size-3.5" aria-hidden="true" />
					Hard cap enabled
				</Badge>
			</div>

			<div className="grid gap-3 sm:grid-cols-3">
				<div className="rounded-2xl border border-border/70 bg-secondary/40 p-4">
					<p className="text-xs text-muted-foreground">Available credits</p>
					<p className="mt-1 font-heading text-2xl font-bold tracking-tight tabular-nums">{formatNumber(summary.availableCredits)}</p>
					<p className="mt-0.5 text-xs text-muted-foreground tabular-nums">{summary.formattedBalance}</p>
				</div>
				<div className="rounded-2xl border border-border/70 bg-card p-4">
					<p className="text-xs text-muted-foreground">Reserved for sends</p>
					<p className="mt-1 font-heading text-2xl font-bold tracking-tight tabular-nums">{formatNumber(summary.heldCredits)}</p>
					<p className="mt-0.5 text-xs text-muted-foreground">Unused hold returns automatically</p>
				</div>
				<div className="rounded-2xl border border-border/70 bg-card p-4">
					<p className="text-xs text-muted-foreground">Total accepted sends</p>
					<p className="mt-1 font-heading text-2xl font-bold tracking-tight tabular-nums">{formatNumber(summary.totalUsageCredits)}</p>
					<p className="mt-0.5 text-xs text-muted-foreground">From credit passbook</p>
				</div>
			</div>

			{hasActivity && summary.isLowBalance && (
				<div
					role="status"
					className="flex items-start gap-2 rounded-xl bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300"
				>
					<AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
					<span>
						{summary.isExhausted
							? "Your credit balance is 0. Campaigns pause automatically until you add credits — you are never overcharged."
							: "Your credit balance is running low. Top up soon so scheduled campaigns continue smoothly."}
					</span>
				</div>
			)}

			{entries.length > 0 ? (
				<div className="overflow-x-auto rounded-2xl border border-border/70">
					<table className="w-full text-left text-xs">
						<thead className="border-b border-border/70 bg-muted/35 text-muted-foreground">
							<tr>
								<th className="px-3 py-2 font-medium">Type</th>
								<th className="px-3 py-2 font-medium">Details</th>
								<th className="px-3 py-2 text-right font-medium">Credits</th>
								<th className="px-3 py-2 text-right font-medium">Value</th>
								<th className="px-3 py-2 text-right font-medium">Date</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-border/60">
							{entries.map((entry) => (
								<tr key={entry.id}>
									<td className="px-3 py-2 font-medium whitespace-nowrap">{TYPE_LABEL[entry.type] ?? entry.type}</td>
									<td className="max-w-xs truncate px-3 py-2 text-muted-foreground">{entry.reason || "—"}</td>
									<td
										className={cn(
											"px-3 py-2 text-right font-mono tabular-nums whitespace-nowrap",
											entry.credits > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-foreground"
										)}
									>
										{entry.credits > 0 ? `+${formatNumber(entry.credits)}` : formatNumber(entry.credits)}
									</td>
									<td className="px-3 py-2 text-right font-mono tabular-nums whitespace-nowrap text-muted-foreground">
										{entry.formattedAmount}
									</td>
									<td className="px-3 py-2 text-right whitespace-nowrap text-muted-foreground">{formatDate(entry.createdAt)}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			) : (
				<p className="rounded-xl bg-muted/35 px-3 py-3 text-center text-xs text-muted-foreground">
					No prepaid credit transactions yet. Manual beta top-ups appear here instantly.
				</p>
			)}
		</section>
	);
}
