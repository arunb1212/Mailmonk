import Link from "next/link";
import { Clock, Download, ShieldCheck } from "lucide-react";
import FormAppeal from "@/components/FormAppeal";
import { APP_NAME, SUPPORT_EMAIL } from "@/lib/config";
import { getPageMetadata } from "@/lib/site";

export const metadata = getPageMetadata({
	title: "Submit an Appeal",
	description: `Request a human review of a paused or restricted ${APP_NAME} workspace. No login required.`,
	path: "/appeal",
});

export default async function AppealPage({ searchParams }) {
	const params = (await searchParams) ?? {};
	const initialEmail = typeof params.email === "string" ? params.email.trim().slice(0, 320) : "";
	const initialAccountId = typeof params.accountId === "string" ? params.accountId.trim().slice(0, 64) : "";
	return (
		<main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 pt-10 pb-20 sm:px-6 lg:px-8">
			<div className="flex flex-col gap-3">
				<span className="w-fit rounded-full bg-card px-3.5 py-1 text-xs font-medium text-foreground shadow-border">
					Human review · No sign-in required
				</span>
				<h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">Request a workspace review</h1>
				<p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
					If sending on your {APP_NAME} workspace was paused by an automated bounce, complaint, or content check, explain how you cleaned your list or why the flag was a false positive. A real person reviews every appeal.
				</p>
			</div>

			<div className="grid gap-4 sm:grid-cols-3">
				<div className="rounded-2xl bg-card p-4 shadow-border">
					<Clock className="size-4 text-brand" />
					<p className="mt-2 font-heading text-sm font-semibold">1 business day SLA</p>
					<p className="mt-1 text-xs text-muted-foreground">Every appeal receives a written human decision by email.</p>
				</div>
				<div className="rounded-2xl bg-card p-4 shadow-border">
					<Download className="size-4 text-brand" />
					<p className="mt-2 font-heading text-sm font-semibold">Your data stays yours</p>
					<p className="mt-1 text-xs text-muted-foreground">Paused workspaces can still read and export contacts anytime.</p>
				</div>
				<div className="rounded-2xl bg-card p-4 shadow-border">
					<ShieldCheck className="size-4 text-brand" />
					<p className="mt-2 font-heading text-sm font-semibold">Plain policy rules</p>
					<p className="mt-1 text-xs text-muted-foreground">
						See our{" "}
						<Link href="/aup" className="underline underline-offset-4 hover:text-foreground">
							Acceptable Use Policy
						</Link>{" "}
						for details.
					</p>
				</div>
			</div>

			<div className="rounded-3xl bg-card p-6 shadow-border sm:p-8">
				<FormAppeal initialEmail={initialEmail} initialAccountId={initialAccountId} />
				<p className="mt-4 text-xs text-muted-foreground">
					Need direct help? Email{" "}
					<a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-foreground underline underline-offset-4">
						{SUPPORT_EMAIL}
					</a>
					.
				</p>
			</div>
		</main>
	);
}
