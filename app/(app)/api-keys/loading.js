import HeaderPage from "@/components/HeaderPage";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
	return (
		<>
			<HeaderPage title="API & Agents" />
			<div className="flex flex-col gap-4">
				<Skeleton className="h-40 rounded-2xl" />
				<Skeleton className="h-48 rounded-2xl" />
			</div>
		</>
	);
}
