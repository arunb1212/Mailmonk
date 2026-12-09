import HeaderPage from "@/components/HeaderPage";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
	return (
		<>
			<HeaderPage title="Account" />
			<div className="flex flex-col gap-4">
				<Skeleton className="h-40 rounded-2xl" />
				<Skeleton className="h-44 rounded-2xl" />
			</div>
		</>
	);
}
