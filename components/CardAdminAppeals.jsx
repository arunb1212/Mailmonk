"use client";

import { useTransition } from "react";
import { Check, Loader2, X } from "lucide-react";
import { updateAppealAction } from "@/app/admin/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { toast } from "@/lib/toast";

// Lists workspace appeals submitted on /appeal so admins can resolve or dismiss them with audit trail.
export default function CardAdminAppeals({ appeals }) {
	return (
		<div className="flex flex-col gap-4 rounded-xl bg-card p-4 shadow-border">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<div className="flex flex-col gap-1">
					<p className="text-sm font-medium">Workspace appeals</p>
					<p className="text-xs text-muted-foreground">
						Submitted via /appeal by workspace owners requesting manual review.
					</p>
				</div>
				<Badge variant="secondary" className="tabular-nums">
					{appeals.filter((item) => item.status === "pending").length} pending
				</Badge>
			</div>

			{appeals.length > 0 ? (
				<ul className="divide-y divide-border/70 rounded-lg border border-border/70">
					{appeals.map((item) => (
						<AppealRow key={item._id} appeal={item} />
					))}
				</ul>
			) : (
				<p className="rounded-lg bg-muted/35 px-3 py-4 text-center text-xs text-muted-foreground">No appeals submitted yet.</p>
			)}
		</div>
	);
}

function AppealRow({ appeal }) {
	const [isPending, startTransition] = useTransition();
	const isOpen = appeal.status === "pending";

	function decide(status) {
		startTransition(async () => {
			const res = await updateAppealAction(appeal._id, status);
			if (res?.error) return void toast.error(res.error);
			toast.success(status === "resolved" ? "Appeal marked resolved" : "Appeal dismissed");
		});
	}

	return (
		<li className="flex flex-wrap items-start justify-between gap-3 px-3 py-3 text-sm">
			<div className="min-w-0 flex-1 space-y-1">
				<div className="flex flex-wrap items-center gap-2">
					<span className="font-mono text-xs font-medium">{appeal.email}</span>
					{appeal.accountId && <span className="font-mono text-[11px] text-muted-foreground">#{appeal.accountId}</span>}
					<Badge variant={isOpen ? "outline" : "secondary"} className="text-[11px] font-normal">
						{appeal.status}
					</Badge>
				</div>
				<p className="text-xs text-pretty text-muted-foreground">{appeal.summary}</p>
				<p className="text-[11px] text-muted-foreground">
					Submitted {formatDate(appeal.createdAt)}
					{appeal.reviewedBy ? ` · reviewed by ${appeal.reviewedBy}` : ""}
				</p>
			</div>
			{isOpen && (
				<div className="flex shrink-0 items-center gap-1.5">
					<Button type="button" size="xs" variant="outline" onClick={() => decide("dismissed")} disabled={isPending}>
						{isPending ? <Loader2 className="size-3 animate-spin" /> : <X className="size-3" />}
						Dismiss
					</Button>
					<Button type="button" size="xs" onClick={() => decide("resolved")} disabled={isPending}>
						{isPending ? <Loader2 className="size-3 animate-spin" /> : <Check className="size-3" />}
						Resolve
					</Button>
				</div>
			)}
		</li>
	);
}
