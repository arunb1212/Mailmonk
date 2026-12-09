import TextEmpty from "@/components/TextEmpty";
import { cn } from "@/lib/utils";

// change: { text, note, title, isUp } after the detail, for a comparison like "+4.2% vs avg", the note left out when the
// card is too narrow to keep it on the detail's line; only a rise gets a color.
export default function CardStat({ label, value, detail, change, tone = "default", highlight = false, icon: Icon = null, className }) {
	return (
		<div
			className={cn(
				"@container flex flex-col justify-between gap-3 rounded-2xl p-4 sm:p-5 transition-shadow duration-150",
				highlight ? "bg-coral-gradient text-brand-foreground shadow-sm" : "bg-card shadow-border",
				className
			)}
		>
			<div className="flex items-center justify-between gap-2">
				<span className={cn("text-[13px] font-medium", highlight ? "text-white/90" : "text-muted-foreground")}>{label}</span>
				{Icon && (
					<span
						aria-hidden="true"
						className={cn(
							"grid size-8 shrink-0 place-items-center rounded-full",
							highlight ? "bg-white/20 text-white" : "bg-secondary text-foreground/80"
						)}
					>
						<Icon className="size-4" />
					</span>
				)}
			</div>
			<span className={cn("font-heading text-2xl font-bold tracking-tight tabular-nums sm:text-[1.75rem]", !highlight && VALUE_TONES[tone])}>
				{value ?? <TextEmpty />}
			</span>
			{(detail || change) && (
				<span className={cn("flex flex-wrap items-center gap-1.5 text-xs tabular-nums", highlight ? "text-white/85" : "text-muted-foreground")}>
					{change && (
						<span
							title={change.title}
							className={cn(
								"inline-flex items-center rounded-full px-2 py-0.5 font-medium",
								highlight
									? "bg-white/20 text-white"
									: change.isUp
										? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400"
										: "bg-secondary text-muted-foreground"
							)}
						>
							{change.text}
							{change.note && <span className="@max-[9rem]:hidden"> {change.note}</span>}
						</span>
					)}
					{detail && <span>{detail}</span>}
				</span>
			)}
		</div>
	);
}

const VALUE_TONES = {
	default: "",
	good: "text-emerald-600 dark:text-emerald-400",
	warn: "text-amber-600 dark:text-amber-400",
	bad: "text-red-600 dark:text-red-400",
};
