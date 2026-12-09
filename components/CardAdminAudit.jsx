import TextEmpty from "@/components/TextEmpty";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate } from "@/lib/format";

const ACTION_LABELS = {
	"account.block": "Paused account",
	"account.unblock": "Unblocked account",
	"account.meta": "Updated plan/notes",
	"account.limits": "Updated limits",
	"account.comp_grant": "Granted free plan",
	"account.comp_revoke": "Ended free plan",
	"allowlist.add": "Added allowlist",
	"allowlist.remove": "Removed allowlist",
	"attention.dismiss": "Dismissed alert",
	"alert_type.dismiss": "Dismissed alert type",
	"content_review.approve": "Approved content",
	"content_review.reject": "Rejected content",
	"signup_email.approve": "Approved signup email",
	"signup_email.reject": "Rejected signup email",
	"suppression.remove": "Cleared suppression",
	"appeal.resolved": "Resolved appeal",
	"appeal.dismissed": "Dismissed appeal",
};

function summarizeChange(log) {
	if (log.reason) return log.reason;
	if (log.action === "account.meta" && log.after) {
		const parts = [];
		if (log.after.planLabel) parts.push(`tier: ${log.after.planLabel}`);
		if (log.after.adminNotes) parts.push("notes updated");
		return parts.join(" · ") || "cleared metadata";
	}
	if (log.action === "allowlist.add" && log.after?.note) return log.after.note;
	if (log.action === "account.limits" && log.after) {
		return `emails: ${log.after.emailsPerMonth ?? "plan"}, subscribers: ${log.after.subscribers ?? "plan"}`;
	}
	return null;
}

export default function CardAdminAudit({ logs }) {
	if (logs.length === 0) {
		return (
			<p className="rounded-xl bg-card px-4 py-8 text-center text-sm text-muted-foreground shadow-border">
				No admin actions recorded yet.
			</p>
		);
	}

	return (
		<div className="overflow-hidden rounded-xl bg-card shadow-border [&_[data-slot=table-container]]:max-h-[min(22rem,55dvh)] [&_[data-slot=table-container]]:overflow-y-auto [&_th]:sticky [&_th]:top-0 [&_th]:z-10 [&_th]:bg-card [&_th]:shadow-[inset_0_-1px_0_var(--border)]">
			<Table>
				<TableHeader>
					<TableRow className="hover:bg-transparent">
						<TableHead className="pl-4">Action</TableHead>
						<TableHead>Target</TableHead>
						<TableHead className="hidden md:table-cell">Details</TableHead>
						<TableHead className="hidden sm:table-cell">Admin</TableHead>
						<TableHead className="pr-4 text-right">Date</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{logs.map((log) => {
						const summary = summarizeChange(log);
						return (
							<TableRow key={log._id} className="tabular-nums">
								<TableCell className="pl-4">
									<Badge variant="secondary" className="font-normal">
										{ACTION_LABELS[log.action] ?? log.action}
									</Badge>
								</TableCell>
								<TableCell className="max-w-48 truncate font-mono text-xs">{log.targetId}</TableCell>
								<TableCell className="hidden max-w-64 truncate text-xs text-muted-foreground md:table-cell" title={summary ?? undefined}>
									{summary ?? <TextEmpty />}
								</TableCell>
								<TableCell className="hidden max-w-44 truncate text-xs text-muted-foreground sm:table-cell">{log.actor}</TableCell>
								<TableCell className="pr-4 text-right text-xs text-muted-foreground">{formatDate(log.createdAt)}</TableCell>
							</TableRow>
						);
					})}
				</TableBody>
			</Table>
		</div>
	);
}
