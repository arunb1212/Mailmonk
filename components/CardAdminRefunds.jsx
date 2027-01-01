"use client";

import { useTransition } from "react";
import { Check, Loader2, RotateCcw, X } from "lucide-react";
import { decideRefundAction } from "@/app/admin/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMinorUnits } from "@/lib/credit-rules";
import { formatDate, formatNumber } from "@/lib/format";
import { toast } from "@/lib/toast";

// Admin panel to approve or reject pro-rated unused credit refund requests (C10).
export default function CardAdminRefunds({ requests = [] }) {
	const [isPending, startTransition] = useTransition();

	function decide(id, decision) {
		startTransition(async () => {
			const res = await decideRefundAction(id, decision);
			if (res?.error) return void toast.error(res.error);
			toast.success(decision === "approved" ? "Refund approved & deducted from ledger" : "Refund request rejected");
		});
	}

	return (
		<div className="flex flex-col gap-3 rounded-xl bg-card p-4 shadow-border">
			<div className="flex items-center justify-between gap-2">
				<div>
					<p className="flex items-center gap-1.5 text-sm font-medium">
						<RotateCcw className="size-4 text-brand" aria-hidden="true" />
						Refund requests
					</p>
					<p className="text-xs text-muted-foreground">Approving writes an idempotent REFUND entry to the credit ledger.</p>
				</div>
				<Badge variant="secondary" className="tabular-nums">
					{requests.filter((r) => r.status === "pending").length} pending
				</Badge>
			</div>

			{requests.length > 0 ? (
				<ul className="divide-y divide-border/70 rounded-lg border border-border/70">
					{requests.map((item) => (
						<li key={item._id} className="flex flex-wrap items-start justify-between gap-3 px-3 py-2.5 text-xs">
							<div className="min-w-0 flex-1 space-y-0.5">
								<div className="flex flex-wrap items-center gap-2">
									<span className="font-mono font-medium">{item.accountId}</span>
									<Badge variant={item.status === "pending" ? "outline" : "secondary"} className="text-[10px]">
										{item.status}
									</Badge>
									<span className="font-mono tabular-nums">
										{formatNumber(item.credits)} cr · {formatMinorUnits(item.amountMinor, item.currency)}
									</span>
								</div>
								{item.reason && <p className="text-muted-foreground">{item.reason}</p>}
								<p className="text-[11px] text-muted-foreground">
									{item.requestedBy || "owner"} · {formatDate(item.createdAt)}
								</p>
							</div>
							{item.status === "pending" && (
								<div className="flex shrink-0 items-center gap-1.5">
									<Button type="button" size="xs" variant="outline" disabled={isPending} onClick={() => decide(item._id, "rejected")}>
										{isPending ? <Loader2 className="size-3 animate-spin" /> : <X className="size-3" />}
										Reject
									</Button>
									<Button type="button" size="xs" disabled={isPending} onClick={() => decide(item._id, "approved")}>
										{isPending ? <Loader2 className="size-3 animate-spin" /> : <Check className="size-3" />}
										Approve
									</Button>
								</div>
							)}
						</li>
					))}
				</ul>
			) : (
				<p className="rounded-lg bg-muted/35 px-3 py-4 text-center text-xs text-muted-foreground">No refund requests yet.</p>
			)}
		</div>
	);
}
