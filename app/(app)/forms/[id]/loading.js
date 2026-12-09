import { Skeleton } from "@/components/ui/skeleton";

export default function FormDetailLoading() {
	return (
		<div className="flex flex-col gap-6">
			<Skeleton className="h-16 w-full rounded-2xl" />
			<Skeleton className="h-10 w-72 rounded-full" />
			<Skeleton className="h-96 w-full rounded-2xl" />
		</div>
	);
}
