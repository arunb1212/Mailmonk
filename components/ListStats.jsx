import { CheckCheck, MailOpen, MousePointerClick, Send, ShieldAlert } from "lucide-react";
import TextEmpty from "@/components/TextEmpty";
import TooltipChange from "@/components/TooltipChange";
import { LIMITS } from "@/lib/config";
import { formatChange, formatCompact, formatNumber, formatRate } from "@/lib/format";
import { rateTone } from "@/lib/health";
import { compareCount, compareRate } from "@/lib/overview-series";
import { cn } from "@/lib/utils";

// 2x2 Bento KPI grid (Sent highlight card in coral gradient + Delivered, Opened, Clicked) + deliverability health strip.
export default function ListStats({ current, previous, span }) {
	const reached = current.delivered || current.sent;
	const previousReached = previous.delivered || previous.sent;
	const rate = (key, total, previousTotal, digits = 1) => ({
		value: formatRate(current[key], total, digits),
		previousValue: formatRate(previous[key], previousTotal, digits),
		change: compareRate(current[key], total, previous[key], previousTotal),
		digits,
	});

	const cards = [
		{
			label: "Emails Sent",
			value: formatCompact(current.sent),
			title: formatNumber(current.sent),
			previousValue: formatNumber(previous.sent),
			change: compareCount(current.sent, previous.sent),
			digits: 0,
			isCount: true,
			icon: Send,
			highlight: true,
		},
		{ label: "Delivered", ...rate("delivered", current.sent, previous.sent), higherIsBetter: true, icon: CheckCheck },
		{ label: "Opened", ...rate("opened", reached, previousReached), higherIsBetter: true, icon: MailOpen },
		{ label: "Clicked", ...rate("clicked", reached, previousReached), higherIsBetter: true, icon: MousePointerClick },
	];

	const bounceRate = formatRate(current.bounced, current.sent, 2);
	const complaintRate = formatRate(current.complained, current.sent, 3);
	const bounceTone = rateTone(current.bounced, current.sent, LIMITS.pause.bounceRate);
	const complaintTone = rateTone(current.complained, current.sent, LIMITS.pause.complaintRate);

	return (
		<div className="flex h-full flex-col gap-3">
			<dl className="grid flex-1 grid-cols-2 gap-3.5">
				{cards.map(({ label, value, title, previousValue, change, digits, isCount, higherIsBetter, icon: Icon, highlight }) => {
					const text = formatChange(change, { digits });
					const previousLabel = `${previousValue} in the previous ${span}`;
					const tone = changeTone(change, digits, isCount, higherIsBetter);
					return (
						<div
							key={label}
							className={cn(
								"flex flex-col justify-between gap-3 rounded-3xl p-4 sm:p-5",
								highlight ? "bg-coral-gradient text-white shadow-sm" : "bg-card text-foreground shadow-border"
							)}
						>
							<div className="flex items-center justify-between gap-2">
								<dt className={cn("text-xs font-medium sm:text-[13px]", highlight ? "text-white/90" : "text-muted-foreground")}>
									{label}
								</dt>
								<span
									aria-hidden="true"
									className={cn(
										"grid size-8 shrink-0 place-items-center rounded-full",
										highlight ? "bg-white/20 text-white" : "bg-secondary text-foreground/80"
									)}
								>
									<Icon className="size-4" />
								</span>
							</div>
							<dd title={title} className="font-heading text-2xl font-bold tracking-tight tabular-nums sm:text-[1.75rem]">
								{value ?? <TextEmpty />}
							</dd>
							<dd className="flex items-center gap-1.5 text-xs tabular-nums">
								{text ? (
									<TooltipChange label={previousLabel}>
										<span
											className={cn(
												"inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium",
												highlight
													? "bg-white/20 text-white"
													: tone === "good"
														? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400"
														: tone === "bad"
															? "bg-red-500/12 text-red-600 dark:text-red-400"
															: "bg-secondary text-muted-foreground"
											)}
										>
											{text}
										</span>
										<span className="sr-only"> ({previousLabel})</span>
									</TooltipChange>
								) : (
									<span className={cn("text-[11px]", highlight ? "text-white/75" : "text-muted-foreground")}>
										This {span}
									</span>
								)}
							</dd>
						</div>
					);
				})}
			</dl>

			<div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-card px-4 py-2.5 text-xs shadow-border tabular-nums">
				<span className="flex items-center gap-1.5 font-medium text-muted-foreground">
					<ShieldAlert className="size-3.5 text-brand" aria-hidden="true" />
					Safety rates
				</span>
				<div className="flex items-center gap-4">
					<span>
						Bounce{" "}
						<strong className={cn("font-semibold", VALUE_TONES[bounceTone] || "text-foreground")}>
							{bounceRate ?? "0%"}
						</strong>
					</span>
					<span>
						Complaints{" "}
						<strong className={cn("font-semibold", VALUE_TONES[complaintTone] || "text-foreground")}>
							{complaintRate ?? "0%"}
						</strong>
					</span>
				</div>
			</div>
		</div>
	);
}

// Sent volume is neither good nor bad; rates are, in their own direction.
function changeTone(change, digits, isCount, higherIsBetter) {
	const rounded = Number((change ?? 0).toFixed(digits));
	if (isCount || rounded === 0) return "neutral";
	return rounded > 0 === Boolean(higherIsBetter) ? "good" : "bad";
}

const VALUE_TONES = {
	default: "",
	warn: "text-amber-600 dark:text-amber-400",
	bad: "text-red-600 dark:text-red-400",
};
