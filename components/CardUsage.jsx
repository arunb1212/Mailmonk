import { formatDate, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

// isShared: the account has several newsletters, and these count all of them.
export default function CardUsage({ usage, isShared = false, now = new Date() }) {
	const resetsAt = usage.periodEnd && new Date(usage.periodEnd) > now ? `Resets ${formatDate(usage.periodEnd)}` : null;

	return (
		<div className="grid gap-4 sm:grid-cols-2">
			<MeterUsage label="Monthly Send Limit" used={usage.emailsSent} limit={usage.emailsLimit} detail={resetsAt} />
			<MeterUsage
				label="Active Subscribers"
				used={usage.subscribers}
				limit={usage.subscribersLimit}
				detail={isShared ? "All newsletters" : "Active contacts"}
			/>
		</div>
	);
}

export function MeterUsage({ label, used, limit, detail, valueText = null }) {
	const ratio = limit > 0 ? used / limit : used > 0 ? 1 : 0;

	return (
		<div className="flex flex-col gap-3 rounded-3xl bg-card p-5 shadow-border">
			<div className="flex items-baseline justify-between gap-3">
				<span className="font-heading text-sm font-semibold text-foreground">{label}</span>
				{detail && <span className="text-xs text-muted-foreground">{detail}</span>}
			</div>
			<div
				role="meter"
				aria-label={label}
				aria-valuemin={0}
				aria-valuemax={limit}
				aria-valuenow={Math.min(used, limit)}
				className="h-3 overflow-hidden rounded-full bg-stripe-track"
			>
				<div
					className={cn("h-full rounded-full transition-[width] duration-500", meterTone(ratio))}
					style={{ width: `${Math.max(Math.min(ratio, 1) * 100, ratio > 0 ? 4 : 0)}%` }}
				/>
			</div>
			<div className="flex items-baseline justify-between gap-2 text-xs tabular-nums">
				<span className="font-semibold text-foreground">
					{valueText ?? `${formatNumber(used)} used out of`}
				</span>
				<span className="font-semibold text-foreground">{valueText ? detail : formatNumber(limit)}</span>
			</div>
		</div>
	);
}

function meterTone(ratio) {
	if (ratio >= 1) return "bg-red-500";
	if (ratio >= 0.9) return "bg-amber-500";
	return "bg-coral-stripe";
}
