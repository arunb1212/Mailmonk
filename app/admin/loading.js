import HeaderPage from "@/components/HeaderPage";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
	return (
		<>
			<HeaderPage title="Overview" />
			<div className="flex flex-col gap-6">
				<div className="grid grid-cols-2 gap-3.5 lg:grid-cols-3">
					{[0, 1, 2].map((index) => (
						<Skeleton key={index} className="h-24 rounded-2xl" />
					))}
				</div>
				<Skeleton className="h-72 rounded-2xl" />
				<Skeleton className="h-64 rounded-2xl" />
			</div>
		</>
	);
}
