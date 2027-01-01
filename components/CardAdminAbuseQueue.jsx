"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Flag, Loader2, ShieldAlert } from "lucide-react";
import { decideAbuseReviewAction } from "@/app/admin/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/format";
import { toast } from "@/lib/toast";

// Admin abuse review queue for new public signups and flagged workspaces (C15).
export default function CardAdminAbuseQueue({ accounts = [] }) {
	const [accountId, setAccountId] = useState("");
	const [note, setNote] = useState("");
	const [isPending, startTransition] = useTransition();

	function decide(targetId, status, customNote = "") {
		startTransition(async () => {
			const res = await decideAbuseReviewAction({ accountId: targetId, status, note: customNote });
			if (res?.error) return void toast.error(res.error);
			toast.success(`Account marked ${status.replace("_", " ")}`);
			setAccountId("");
			setNote("");
		});
	}

	return (
		<div className="flex flex-col gap-3 rounded-xl bg-card p-4 shadow-border">
			<div className="flex items-center justify-between gap-2">
				<div>
					<p className="flex items-center gap-1.5 text-sm font-medium">
						<ShieldAlert className="size-4 text-brand" aria-hidden="true" />
						Abuse review queue
					</p>
					<p className="text-xs text-muted-foreground">
						Pending accounts are capped at 50 emails/day; flagged accounts at 0/day; approved accounts ramp 200 → 15,000/day.
					</p>
				</div>
				<Badge variant="secondary" className="tabular-nums">
					{accounts.length} queued
				</Badge>
			</div>

			<div className="grid gap-2 rounded-lg border border-border/70 bg-muted/25 p-3 sm:grid-cols-3">
				<Input
					value={accountId}
					onChange={(e) => setAccountId(e.target.value)}
					placeholder="Account ID to review"
					aria-label="Account ID to review"
					className="bg-background font-mono text-xs"
				/>
				<Input
					value={note}
					onChange={(e) => setNote(e.target.value)}
					placeholder="Review note (optional)"
					aria-label="Review note"
					className="bg-background text-xs"
				/>
				<div className="flex items-center gap-1.5">
					<Button type="button" size="sm" variant="outline" disabled={isPending || !accountId.trim()} onClick={() => decide(accountId.trim(), "pending_review", note)}>
						Hold
					</Button>
					<Button type="button" size="sm" variant="outline" disabled={isPending || !accountId.trim()} onClick={() => decide(accountId.trim(), "flagged", note)}>
						<Flag className="size-3.5" />
						Flag
					</Button>
					<Button type="button" size="sm" disabled={isPending || !accountId.trim()} onClick={() => decide(accountId.trim(), "approved", note)}>
						{isPending ? <Loader2 className="size-3.5 animate-spin" /> : <CheckCircle2 className="size-3.5" />}
						Approve
					</Button>
				</div>
			</div>

			{accounts.length > 0 ? (
				<ul className="divide-y divide-border/70 rounded-lg border border-border/70">
					{accounts.map((item) => (
						<li key={String(item._id)} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
							<div className="flex flex-wrap items-center gap-2">
								<span className="font-mono font-medium">{String(item._id)}</span>
								<Badge variant="outline" className="text-[10px]">
									{item.abuseReview?.status ?? "pending_review"}
								</Badge>
								<span className="text-[11px] text-muted-foreground">Joined {formatDate(item.createdAt)}</span>
								{item.abuseReview?.note && <span className="text-[11px] text-muted-foreground">· {item.abuseReview.note}</span>}
							</div>
							<div className="flex items-center gap-1.5">
								<Button type="button" size="xs" variant="outline" disabled={isPending} onClick={() => decide(String(item._id), "flagged")}>
									Flag
								</Button>
								<Button type="button" size="xs" disabled={isPending} onClick={() => decide(String(item._id), "approved")}>
									Approve
								</Button>
							</div>
						</li>
					))}
				</ul>
			) : (
				<p className="rounded-lg bg-muted/35 px-3 py-4 text-center text-xs text-muted-foreground">
					Abuse review queue is clear.
				</p>
			)}
		</div>
	);
}
