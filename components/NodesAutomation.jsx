"use client";

import { memo, useState } from "react";
import { BaseEdge, EdgeLabelRenderer, Handle, Position, getSmoothStepPath, getStraightPath } from "@xyflow/react";
import {
	CircleAlert,
	ClipboardList,
	Clock,
	Flag,
	ListPlus,
	Mail,
	MousePointerClick,
	Plus,
	Split,
	Tag,
	TagPlus,
	TagX,
	TextCursorInput,
	Trash2,
	UserPlus,
	Zap,
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatNumber, formatRate } from "@/lib/format";
import { cn } from "@/lib/utils";

// The automation canvas's nodes and edges (components/CanvasAutomation.jsx): the trigger, each step down its path, a
// condition's two branches side by side under it, and an end under each path. Each node's size is fixed, so the layout
// knows where everything is before it renders, and each card fills its size.
export const NODE_SIZES = {
	trigger: { width: 320, height: 116 },
	email: { width: 320, height: 116 },
	wait: { width: 200, height: 48 },
	condition: { width: 300, height: 100 },
	action: { width: 300, height: 100 },
	end: { width: 120, height: 40 },
};

export const ROLE_BADGE_CLASSES = {
	trigger: "bg-brand/12 text-brand",
	email: "bg-sky-500/12 text-sky-600 dark:text-sky-400",
	wait: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
	condition: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
	action: "bg-violet-500/12 text-violet-600 dark:text-violet-400",
};

export const STEP_LOOKS = {
	email: { icon: Mail, label: "Email", description: "Send an email" },
	wait: { icon: Clock, label: "Wait", description: "Pause before the next step" },
	condition: { icon: Split, label: "Condition", description: "Split the path in two" },
	action: { icon: Zap, label: "Action", description: "Tag them, or update a field" },
};

export const TRIGGER_ICONS = {
	joined: UserPlus,
	form_submitted: ClipboardList,
	tagged: Tag,
	clicked: MousePointerClick,
	added: ListPlus,
};
export const ACTION_ICONS = { add_tag: TagPlus, remove_tag: TagX, set_field: TextCursorInput };
// The platform's notice colors: amber for what to fix before it can go on, red for an email that can't be sent.
export const PROBLEM_TONES = {
	warning: "bg-amber-50 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200",
	stopped: "bg-red-50 text-red-900 dark:bg-red-500/10 dark:text-red-200",
};
// How far above a branch's first step its + sits, under the bend where its name is.
export const BRANCH_PLUS_OFFSET = 22;

// The edges' handles: there to draw the path, never to connect by hand.
function Handles({ hasTarget = true, hasSource = true }) {
	return (
		<>
			{hasTarget && <Handle type="target" position={Position.Top} isConnectable={false} className="pointer-events-none! opacity-0!" />}
			{hasSource && <Handle type="source" position={Position.Bottom} isConnectable={false} className="pointer-events-none! opacity-0!" />}
		</>
	);
}

export function IconStep({ icon: Icon, role = null, className }) {
	return (
		<span className={cn("grid size-9 shrink-0 place-items-center rounded-xl bg-muted text-foreground", role && ROLE_BADGE_CLASSES[role], className)}>
			<Icon className="size-4.5" />
		</span>
	);
}

// Selected nodes get a ring; simulator highlights the active path in brand coral and dims non-taken branches.
function cardClass({ selected, dragging, simState }) {
	return cn(
		"group relative flex h-full w-full flex-col rounded-2xl bg-card text-left shadow-border transition-[box-shadow,scale,rotate,opacity] duration-200 ease-out",
		"hover:shadow-border-hover",
		selected && "ring-2 ring-foreground ring-offset-2 ring-offset-background",
		!selected && simState === "active" && "ring-2 ring-brand/70 ring-offset-2 ring-offset-background",
		simState === "dimmed" && "opacity-35",
		dragging && "scale-[1.03] rotate-1 shadow-float"
	);
}

function ButtonRemove({ onRemove, label }) {
	return (
		<button
			type="button"
			aria-label={label}
			onClick={(event) => {
				event.stopPropagation();
				onRemove();
			}}
			className="nodrag absolute -top-2.5 -right-2.5 grid size-7 place-items-center rounded-full bg-card text-muted-foreground opacity-0 shadow-border transition-[opacity,color,scale] duration-150 group-hover:opacity-100 hover:text-foreground focus-visible:opacity-100 active:scale-90 max-md:opacity-100"
		>
			<Trash2 className="size-3.5" />
		</button>
	);
}

// A card's words next to its icon, centered in the space above its footer.
function CardBody({ icon, role = null, children }) {
	return (
		<div className="flex min-h-0 flex-1 items-center gap-3 px-4">
			<IconStep icon={icon} role={role} />
			<div className="flex min-w-0 flex-1 flex-col">{children}</div>
		</div>
	);
}

// tone: a PROBLEM_TONES key, for a footer that says what to fix.
function CardFooter({ tone = null, children }) {
	return (
		<div
			className={cn(
				"flex h-9 shrink-0 items-center gap-3 border-t border-border/60 px-4 text-xs text-muted-foreground tabular-nums",
				tone && ["rounded-b-2xl border-transparent font-medium", PROBLEM_TONES[tone]]
			)}
		>
			{children}
		</div>
	);
}

export const NodeTrigger = memo(function NodeTrigger({ data, selected }) {
	const { title, detail, type, isOn, entered, problem, simState } = data;
	return (
		<div className={cardClass({ selected, simState })}>
			<Handles hasTarget={false} />
			<CardBody icon={TRIGGER_ICONS[type] ?? UserPlus} role="trigger">
				<span className="text-xs text-muted-foreground">When someone</span>
				<span className="truncate font-medium">{title}</span>
				<span className="truncate text-xs text-muted-foreground">{detail}</span>
			</CardBody>
			<CardFooter tone={problem ? "warning" : null}>
				{problem ? (
					<TextProblem>{problem}</TextProblem>
				) : isOn ? (
					<>
						<span className="relative flex size-2">
							<span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60 motion-reduce:animate-none" />
							<span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
						</span>
						<span>Live</span>
						<span className="ml-auto">{formatNumber(entered)} entered</span>
					</>
				) : (
					<span>Starts when you turn it on</span>
				)}
			</CardFooter>
		</div>
	);
});

export const NodeEmail = memo(function NodeEmail({ data, selected, dragging }) {
	const { step, number, timing, stats, waiting, review, problem, simState, onRemove } = data;
	const sent = stats?.sent ?? 0;
	return (
		<div className={cn(cardClass({ selected, dragging, simState }), "cursor-grab active:cursor-grabbing")}>
			<Handles />
			<ButtonRemove onRemove={onRemove} label={`Delete email ${number}`} />
			<CardBody icon={Mail} role="email">
				<span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
					<span className="truncate">
						Email {number}
						{timing && ` · ${timing}`}
					</span>
					{waiting > 0 && <span className="shrink-0 tabular-nums">{formatNumber(waiting)} on the way</span>}
				</span>
				<span className={cn("truncate font-medium", !step.subject?.trim() && "text-muted-foreground")}>{step.subject?.trim() || "Untitled email"}</span>
				<span className="truncate text-xs text-muted-foreground">{step.previewText?.trim() || "No preview text"}</span>
			</CardBody>
			<CardFooter tone={review?.status === "rejected" ? "stopped" : review || problem ? "warning" : null}>
				{review ? (
					<TextProblem>{review.status === "rejected" ? "Can't be sent" : "In review"}</TextProblem>
				) : problem ? (
					<TextProblem>{problem}</TextProblem>
				) : sent > 0 ? (
					<>
						<span>{formatNumber(sent)} sent</span>
						<span>{formatRate(stats.opened, sent, 0)} opened</span>
						<span>{formatRate(stats.clicked, sent, 0)} clicked</span>
					</>
				) : (
					<span>Not sent yet</span>
				)}
			</CardFooter>
		</div>
	);
});

export const NodeCondition = memo(function NodeCondition({ data, selected, dragging }) {
	const { description, branches, waiting, problem, simState, onRemove } = data;
	const total = (branches?.yes ?? 0) + (branches?.no ?? 0);
	return (
		<div className={cn(cardClass({ selected, dragging, simState }), "cursor-grab active:cursor-grabbing")}>
			<Handles />
			<ButtonRemove onRemove={onRemove} label="Delete this condition" />
			<CardBody icon={Split} role="condition">
				<span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
					<span>If they</span>
					{waiting > 0 && <span className="shrink-0 tabular-nums">{formatNumber(waiting)} waiting</span>}
				</span>
				<span className={cn("truncate font-medium", problem && !description && "text-muted-foreground")}>{description}</span>
			</CardBody>
			<CardFooter tone={problem ? "warning" : null}>
				{problem ? (
					<TextProblem>{problem}</TextProblem>
				) : total > 0 ? (
					<>
						<span>{formatNumber(branches.yes)} yes</span>
						<span>{formatNumber(branches.no)} no</span>
					</>
				) : (
					<span>Nobody checked yet</span>
				)}
			</CardFooter>
		</div>
	);
});

export const NodeAction = memo(function NodeAction({ data, selected, dragging }) {
	const { type, description, done, waiting, problem, simState, onRemove } = data;
	return (
		<div className={cn(cardClass({ selected, dragging, simState }), "cursor-grab active:cursor-grabbing")}>
			<Handles />
			<ButtonRemove onRemove={onRemove} label="Delete this action" />
			<CardBody icon={ACTION_ICONS[type] ?? Zap} role="action">
				<span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
					<span>Then</span>
					{waiting > 0 && <span className="shrink-0 tabular-nums">{formatNumber(waiting)} waiting</span>}
				</span>
				<span className={cn("truncate font-medium", problem && "text-muted-foreground")}>{description}</span>
			</CardBody>
			<CardFooter tone={problem ? "warning" : null}>
				{problem ? <TextProblem>{problem}</TextProblem> : done > 0 ? <span>{formatNumber(done)} done</span> : <span>Nobody yet</span>}
			</CardFooter>
		</div>
	);
});

export const NodeWait = memo(function NodeWait({ data, selected, dragging }) {
	const { label, problem, simState, onRemove } = data;
	return (
		<div
			className={cn(
				cardClass({ selected, dragging, simState }),
				"cursor-grab flex-row items-center justify-center gap-2.5 rounded-full px-4 active:cursor-grabbing",
				problem && PROBLEM_TONES.warning
			)}
		>
			<Handles />
			<ButtonRemove onRemove={onRemove} label="Delete this wait" />
			{problem ? <CircleAlert aria-hidden="true" className="size-4 shrink-0" /> : <Clock className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />}
			<span className="truncate text-sm font-medium">{problem ?? label}</span>
		</div>
	);
});

export const NodeEnd = memo(function NodeEnd({ data }) {
	return (
		<div
			className={cn(
				"flex h-full w-full items-center justify-center gap-2 rounded-full bg-muted px-4 text-sm text-muted-foreground transition-opacity duration-200",
				data.simState === "active" && "ring-2 ring-brand/60 text-foreground",
				data.simState === "dimmed" && "opacity-35"
			)}
		>
			<Handles hasSource={false} />
			<Flag className="size-3.5" />
			<span>End</span>
			{data.finished > 0 && <span className="tabular-nums">· {formatNumber(data.finished)}</span>}
		</div>
	);
});

// Where a dragged step would land: the path opens there, as wide as the step.
export const NodeSlot = memo(function NodeSlot({ data }) {
	return (
		<div
			className={cn(
				"flex h-full w-full items-center justify-center border-2 border-dashed border-foreground/25 bg-background/60 text-xs font-medium text-muted-foreground duration-200 animate-in fade-in-0 zoom-in-95",
				data.type === "wait" ? "rounded-full" : "rounded-2xl"
			)}
		>
			<Handles />
			Drop here
		</div>
	);
});

// What keeps a step from going out, in its footer, in the footer's tone.
function TextProblem({ children }) {
	return (
		<span className="flex min-w-0 items-center gap-1.5">
			<CircleAlert aria-hidden="true" className="size-3.5 shrink-0" />
			<span className="truncate">{children}</span>
		</span>
	);
}

// The path between two nodes: a line (animated coral when live or highlighted in simulator), a + button to insert steps,
// and on a condition's branches their Yes/No pill.
export const EdgeInsert = memo(function EdgeInsert({ id, sourceX, sourceY, targetX, targetY, animated, data }) {
	const isBranch = Boolean(data.branchLabel);
	const simState = data.simState;
	const [path, labelX, labelY] = isBranch
		? getSmoothStepPath({ sourceX, sourceY, targetX, targetY, sourcePosition: Position.Bottom, targetPosition: Position.Top, borderRadius: 16 })
		: getStraightPath({ sourceX, sourceY, targetX, targetY });
	const edgeClass =
		simState === "active"
			? "stroke-brand! [stroke-width:2]! automation-edge-animated"
			: simState === "dimmed"
				? "stroke-foreground/15! [stroke-width:1.5]! opacity-35"
				: animated
					? "stroke-brand/60! [stroke-width:1.75]! automation-edge-animated"
					: "stroke-foreground/20! [stroke-width:1.5]!";

	return (
		<>
			<BaseEdge id={id} path={path} className={edgeClass} />
			<EdgeLabelRenderer>
				{isBranch && (
					<span
						style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
						className={cn(
							"absolute rounded-full bg-background px-2 py-0.5 text-[11px] font-medium shadow-border transition-opacity duration-200",
							simState === "active" ? "text-brand ring-1 ring-brand/40" : "text-muted-foreground",
							simState === "dimmed" && "opacity-35"
						)}
					>
						{data.branchLabel}
					</span>
				)}
				{!data.isQuiet && (
					<div
						style={{ transform: `translate(-50%, -50%) translate(${isBranch ? targetX : labelX}px, ${isBranch ? targetY - BRANCH_PLUS_OFFSET : labelY}px)` }}
						className={cn("nodrag nopan pointer-events-auto absolute transition-opacity duration-200", simState === "dimmed" && "opacity-40")}
					>
						<ButtonInsert onInsert={data.onInsert} label={data.label} types={data.types} />
					</div>
				)}
			</EdgeLabelRenderer>
		</>
	);
});

function ButtonInsert({ onInsert, label, types }) {
	const [isOpen, setIsOpen] = useState(false);
	function insert(type) {
		setIsOpen(false);
		onInsert(type);
	}
	return (
		<Popover open={isOpen} onOpenChange={setIsOpen}>
			<PopoverTrigger asChild>
				<button
					type="button"
					aria-label={label}
					className={cn(
						"grid size-7 place-items-center rounded-full bg-background text-muted-foreground shadow-border transition-[color,scale,background-color] duration-150",
						"hover:scale-110 hover:bg-foreground hover:text-background focus-visible:scale-110 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-95",
						isOpen && "scale-110 bg-foreground text-background"
					)}
				>
					<Plus className={cn("size-4 transition-transform duration-200", isOpen && "rotate-45")} />
				</button>
			</PopoverTrigger>
			<PopoverContent side="right" align="center" className="w-60 p-1.5">
				{types.map((type) => {
					const look = STEP_LOOKS[type];
					return (
						<button
							key={type}
							type="button"
							onClick={() => insert(type)}
							className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors duration-150 hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
						>
							<span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", ROLE_BADGE_CLASSES[type] ?? "bg-muted text-foreground")}>
								<look.icon className="size-4" />
							</span>
							<span className="flex min-w-0 flex-col">
								<span className="text-sm font-medium">{look.label}</span>
								<span className="truncate text-xs text-muted-foreground">{look.description}</span>
							</span>
						</button>
					);
				})}
			</PopoverContent>
		</Popover>
	);
}

export const NODE_TYPES = { trigger: NodeTrigger, email: NodeEmail, wait: NodeWait, condition: NodeCondition, action: NodeAction, end: NodeEnd, slot: NodeSlot };
export const EDGE_TYPES = { insert: EdgeInsert };
