import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
	return (
		<div className="flex flex-col gap-6">
			<Skeleton className="h-9 w-48 rounded-lg" />
			<div className="flex flex-col gap-4">
				<Skeleton className="h-44 rounded-2xl" />
				<Skeleton className="h-44 rounded-2xl" />
			</div>
		</div>
	);
}
