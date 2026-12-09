import Link from "next/link";
import { APP_NAME, SUPPORT_EMAIL } from "@/lib/config";
import { getPageMetadata } from "@/lib/site";

export const metadata = getPageMetadata({
	title: "Acceptable Use Policy (Draft)",
	description: `Draft Acceptable Use Policy for ${APP_NAME}: permission standards, sending limits, and enforcement process.`,
	path: "/aup",
});

export default function AupPage() {
	return (
		<main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 pt-10 pb-20 sm:px-6 lg:px-8">
			<div className="flex flex-col gap-3 rounded-3xl bg-card p-6 shadow-border sm:p-8">
				<span className="w-fit rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
					Draft · Subject to Legal Review
				</span>
				<h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">{APP_NAME} Acceptable Use Policy</h1>
				<p className="text-sm text-muted-foreground">
					Shared deliverability depends on every sender following permission-based email practices. This draft policy sets clear rules and remedies.
				</p>
			</div>

			<div className="flex flex-col gap-6 rounded-3xl bg-card p-6 text-sm leading-relaxed shadow-border sm:p-8">
				<Section title="1. Permission & Consent">
					<ul className="list-disc space-y-1.5 pl-5">
						<li>You may only email recipients who explicitly opted in to hear from you.</li>
						<li>Purchased, rented, scraped, or third-party harvested email lists are strictly forbidden.</li>
						<li>Free webmail domains (such as gmail.com or yahoo.com) cannot be used as your custom From domain for bulk sends.</li>
					</ul>
				</Section>

				<Section title="2. Required Email Elements">
					<p>
						Every newsletter campaign must display truthful From headers, a valid physical postal address, and a clear, working one-click unsubscribe mechanism. Unsubscribes are honored automatically and immediately.
					</p>
				</Section>

				<Section title="3. Prohibited Content">
					<p>
						Phishing, credential harvesting, malware distribution, deceptive impersonation, illegal financial schemes, and unlawful harassment are prohibited and result in immediate sending blocks.
					</p>
				</Section>

				<Section title="4. Reputation Thresholds & Enforcement">
					<p>
						{APP_NAME} monitors bounce and spam complaint rates in real time (warnings above safe thresholds, automatic pause/block if hard bounces, spam traps, or complaints threaten shared IP health). When an account is paused, you receive plain-language details, retain access to export your contacts, and can appeal at{" "}
						<Link href="/appeal" className="font-medium text-brand underline underline-offset-4">
							/appeal
						</Link>{" "}
						or by contacting{" "}
						<a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-brand underline underline-offset-4">
							{SUPPORT_EMAIL}
						</a>
						.
					</p>
				</Section>
			</div>
		</main>
	);
}

function Section({ title, children }) {
	return (
		<section className="flex flex-col gap-2">
			<h2 className="font-heading text-lg font-semibold tracking-tight text-foreground">{title}</h2>
			<div className="text-muted-foreground">{children}</div>
		</section>
	);
}
