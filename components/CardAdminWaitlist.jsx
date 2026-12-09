"use client";

import { useTransition } from "react";
import { Check, Loader2, Sparkles } from "lucide-react";
import { approveWaitlistAction } from "@/app/admin/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { toast } from "@/lib/toast";

// Displays public waitlist requests in /admin with one-click allowlist approval.
export default function CardAdminWaitlist({ entries }) {
	return (
		<div className="flex flex-col gap-4 rounded-xl bg-card p-4 shadow-border">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<div className="flex flex-col gap-1">
					<p className="text-sm font-medium">Waitlist requests</p>
					<p className="text-xs text-muted-foreground">
						Submitted from the public landing page. Approving adds them to the beta allowlist and enables sign-in.
					</p>
				</div>
				<Badge variant="secondary" className="tabular-nums">
					{entries.filter((entry) => entry.status === "pending").length} pending
				</Badge>
			</div>

			{entries.length > 0 ? (
				<ul className="divide-y divide-border/70 rounded-lg border border-border/70">
					{entries.map((entry) => (
						<WaitlistRow key={entry._id ?? entry.email} entry={entry} />
					))}
				</ul>
			) : (
				<p className="rounded-lg bg-muted/35 px-3 py-4 text-center text-xs text-muted-foreground">
					No waitlist requests yet.
				</p>
			)}
		</div>
	);
}

function WaitlistRow({ entry }) {
	const [isPending, startTransition] = useTransition();
	const isInvited = entry.status === "invited";

	function approve() {
		startTransition(async () => {
			const result = await approveWaitlistAction(entry.email);
			if (result?.error) return void toast.error(result.error);
			toast.success(`${entry.email} approved and added to allowlist`);
		});
	}

	return (
		<li className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm">
			<div className="min-w-0 flex-1">
				<div className="flex flex-wrap items-center gap-2">
					<span className="truncate font-mono text-xs font-medium">{entry.email}</span>
					{entry.currentTool && (
						<Badge variant="outline" className="text-[11px] font-normal">
							{entry.currentTool}
						</Badge>
					)}
					{isInvited && (
						<Badge variant="secondary" className="text-[11px] font-normal text-emerald-700 dark:text-emerald-300">
							Invited
						</Badge>
					)}
				</div>
				<p className="text-[11px] text-muted-foreground">Requested {formatDate(entry.createdAt)}</p>
			</div>
			<div className="shrink-0">
				{isInvited ? (
					<span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
						<Check className="size-3.5 text-emerald-600 dark:text-emerald-400" />
						Allowed
					</span>
				) : (
					<Button type="button" size="xs" onClick={approve} disabled={isPending} className="rounded-full">
						{isPending ? (
							<Loader2 className="size-3 animate-spin" />
						) : (
							<>
								<Sparkles className="size-3" />
								Approve
							</>
						)}
					</Button>
				)}
			</div>
		</li>
	);
}
