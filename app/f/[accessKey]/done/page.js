import { CheckCircle2, CircleAlert } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Form submission" };

export default async function FormDonePage({ searchParams }) {
	const query = await searchParams;
	const error = typeof query?.error === "string" ? query.error : null;
	const message = typeof query?.message === "string" ? query.message : "Thanks! Your submission has been received.";

	return (
		<main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-12">
			<div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
				{error ? (
					<CircleAlert className="size-10 text-destructive" aria-hidden="true" />
				) : (
					<CheckCircle2 className="size-10 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
				)}
				<h1 className="text-lg font-semibold">{error ? "Submission failed" : "Submission received"}</h1>
				<p className="text-sm text-pretty text-muted-foreground">{error || message}</p>
			</div>
		</main>
	);
}
