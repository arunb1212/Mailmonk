import CardSettings from "@/components/CardSettings";
import HeaderPage from "@/components/HeaderPage";
import SkeletonCampaigns from "@/components/SkeletonCampaigns";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// The overview while it loads (loading.js): matching the 3-column bento row + bottom charts & table.
export default function SkeletonOverview() {
	return (
		<>
			<HeaderPage title="Overview" subtitle="Loading your campaign activity and deliverability…">
				<Skeleton aria-hidden="true" className="h-9.5 w-40 rounded-full" />
			</HeaderPage>
			<div className="flex flex-col gap-5">
				<div className="grid gap-5 xl:grid-cols-12">
					<div className="rounded-3xl bg-card p-6 shadow-border xl:col-span-4">
						<Skeleton className="h-4 w-32" />
						<Skeleton className="mt-3 h-10 w-36" />
						<div className="mt-5 flex gap-2.5">
							<Skeleton className="h-9.5 flex-1 rounded-full" />
							<Skeleton className="h-9.5 flex-1 rounded-full" />
						</div>
						<div className="mt-6 grid grid-cols-3 gap-2.5">
							{[0, 1, 2].map((index) => (
								<Skeleton key={index} className="h-20 rounded-2xl" />
							))}
						</div>
					</div>
					<div className="xl:col-span-4">
						<SkeletonStats />
					</div>
					<div className="xl:col-span-4">
						<SkeletonSends />
					</div>
				</div>
				<div className="grid gap-5 xl:grid-cols-12">
					<div className="flex flex-col gap-5 xl:col-span-4">
						<Skeleton className="h-28 rounded-3xl" />
						<Skeleton className="h-44 rounded-3xl" />
					</div>
					<div className="flex flex-col gap-5 xl:col-span-8">
						<SkeletonSubscribers />
						<SkeletonCampaigns rows={5} />
					</div>
				</div>
			</div>
		</>
	);
}

export function SkeletonStats() {
	return (
		<div aria-hidden="true" className="grid grid-cols-2 gap-3.5">
			{[0, 1, 2, 3].map((index) => (
				<div key={index} className="flex flex-col justify-between gap-3 rounded-3xl bg-card p-5 shadow-border">
					<Line height="h-4" className="h-3 w-20" />
					<Line height="h-8" className="h-6 w-16" />
					<Line height="h-5" className="h-4 w-12 rounded-full" />
				</div>
			))}
		</div>
	);
}

export function SkeletonSubscribers() {
	return (
		<div aria-hidden="true" className="flex flex-col gap-6 rounded-3xl bg-card p-5 shadow-border sm:p-6">
			<div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
				<div className="flex flex-col gap-1">
					<Line height="h-5" className="h-3 w-24" />
					<Line height="h-9" className="h-7 w-36" />
				</div>
				<div className="flex gap-4">
					<Line height="h-4" className="h-2.5 w-28" />
					<Line height="h-4" className="h-2.5 w-32" />
				</div>
			</div>
			<ChartSkeleton className="h-44 sm:h-52">
				<Skeleton className="absolute inset-x-0 bottom-0 h-3/5 rounded-b-none bg-gradient-to-t from-muted to-muted/20" />
			</ChartSkeleton>
		</div>
	);
}

export function SkeletonSends() {
	return (
		<div aria-hidden="true" className="flex h-full flex-col justify-between gap-5 rounded-3xl bg-card p-5 shadow-border sm:p-6">
			<div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
				<div className="flex flex-col gap-1">
					<Line height="h-5" className="h-3 w-32" />
					<Line height="h-8" className="h-7 w-24" />
				</div>
				<div className="flex gap-3">
					<Line height="h-4" className="h-2.5 w-14" />
					<Line height="h-4" className="h-2.5 w-16" />
				</div>
			</div>
			<ChartSkeleton className="h-44 sm:h-52">
				<div className="absolute inset-0 flex items-end gap-1.5">
					{BAR_HEIGHTS.map((height, hour) => (
						<Skeleton key={hour} className="flex-1 rounded-b-none rounded-t-md" style={{ height: `${height}%` }} />
					))}
				</div>
			</ChartSkeleton>
		</div>
	);
}

export function SkeletonSesAccount() {
	return (
		<div aria-hidden="true" className="overflow-hidden rounded-2xl bg-card shadow-border">
			<div className="grid grid-cols-2 gap-px bg-border/60 lg:grid-cols-4">
				{[20, 14, 22, 16].map((width, index) => (
					<div key={index} className="flex min-h-[66px] flex-col justify-center gap-1.5 bg-card px-4 py-3">
						<Line height="h-4" className="h-2.5 w-16" />
						<div className="flex flex-col gap-1.5">
							<Line height={index < 2 ? "h-6" : "h-5"} className="h-3.5" style={{ width: `${width * 4}px` }} />
							{index === 2 && <Skeleton className="h-1 w-full max-w-32 rounded-full" />}
						</div>
					</div>
				))}
			</div>
		</div>
	);
}

// CardSendingCapacity while the email provider answers: its two lanes of two meters.
export function SkeletonSendingCapacity() {
	return (
		<CardSettings
			title="Sending capacity"
			action={<span className="text-xs text-muted-foreground">Shared by every account</span>}
			stagger={1}
			className="overflow-hidden"
		>
			<div aria-hidden="true" className="grid gap-px bg-border/60 sm:grid-cols-2 lg:grid-cols-1">
				{[24, 36].map((width) => (
					<div key={width} className="flex flex-col gap-3 bg-card px-4 py-3.5">
						<Line height="h-6" className="h-3.5" style={{ width: `${width * 4}px` }} />
						{[0, 1].map((meter) => (
							<div key={meter} className="flex flex-col gap-1.5">
								<div className="flex justify-between">
									<Line height="h-4" className="h-2.5 w-16" />
									<Line height="h-4" className="h-2.5 w-20" />
								</div>
								<Skeleton className="h-1.5 w-full rounded-full" />
							</div>
						))}
					</div>
				))}
			</div>
		</CardSettings>
	);
}

// A skeleton bar centered in a box as tall as the line of text it stands for.
function Line({ height, className, style }) {
	return (
		<span className={cn("flex items-center", height)}>
			<Skeleton className={className} style={style} />
		</span>
	);
}

function ChartSkeleton({ className, children }) {
	return (
		<div className="grid grid-cols-[auto_1fr] gap-x-3">
			<div className="flex w-7 flex-col justify-between py-0.5">
				<Skeleton className="h-2 w-6" />
				<Skeleton className="h-2 w-5" />
				<Skeleton className="h-2 w-6" />
			</div>
			<div className={cn("relative overflow-hidden", className)}>{children}</div>
			<div className="col-start-2 mt-3 flex h-3.5 justify-between">
				{[0, 1, 2, 3, 4].map((index) => (
					<Skeleton key={index} className={cn("h-2 w-9", index % 2 && "hidden sm:block")} />
				))}
			</div>
		</div>
	);
}

const BAR_HEIGHTS = [16, 12, 24, 38, 46, 42, 36, 30, 34, 40, 44, 38, 30, 26, 22, 18];
