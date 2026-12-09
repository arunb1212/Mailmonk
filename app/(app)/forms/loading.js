import HeaderPage from "@/components/HeaderPage";
import { Skeleton } from "@/components/ui/skeleton";

export default function FormsLoading() {
	return (
		<>
			<HeaderPage title="Forms" />
			<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
				{Array.from({ length: 3 }).map((_, index) => (
					<div key={index} className="flex flex-col gap-4 rounded-2xl bg-card p-5 shadow-border">
						<Skeleton className="h-5 w-40" />
						<Skeleton className="h-4 w-full" />
						<Skeleton className="h-8 w-24" />
					</div>
				))}
			</div>
		</>
	);
}
