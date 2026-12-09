import Link from "next/link";
import { APP_NAME, SUPPORT_EMAIL } from "@/lib/config";
import { getPageMetadata } from "@/lib/site";

export const metadata = getPageMetadata({
	title: "Privacy Policy (Draft)",
	description: `Draft Privacy Policy explaining what data ${APP_NAME} collects, how subscriber lists are protected, and data-subject rights.`,
	path: "/privacy",
});

const SUBPROCESSORS = [
	{ name: "Amazon Web Services (SES / S3)", purpose: "Email transmission & uploaded media storage" },
	{ name: "MongoDB Atlas / Managed MongoDB", purpose: "Workspace, campaign, and contact database" },
	{ name: "Upstash", purpose: "Rate limiting and background send queues" },
	{ name: "Resend", purpose: "Transactional login codes and platform notifications" },
	{ name: "Razorpay / Stripe (Planned Phase 2)", purpose: "Payment processing and tax invoicing" },
];

export default function PrivacyPage() {
	return (
		<main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 pt-10 pb-20 sm:px-6 lg:px-8">
			<div className="flex flex-col gap-3 rounded-3xl bg-card p-6 shadow-border sm:p-8">
				<span className="w-fit rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
					Draft · Subject to Legal Review
				</span>
				<h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">{APP_NAME} Privacy Policy</h1>
				<p className="text-sm text-muted-foreground">
					This draft explains what personal data {APP_NAME} collects, how customer subscriber lists are processed, and how we handle deletion, export, and regional privacy requests.
				</p>
			</div>

			<div className="flex flex-col gap-6 rounded-3xl bg-card p-6 text-sm leading-relaxed shadow-border sm:p-8">
				<Section title="1. Data We Collect">
					<ul className="list-disc space-y-1.5 pl-5">
						<li>
							<strong className="text-foreground">Account data:</strong> Email address, display name, profile image, and workspace settings.
						</li>
						<li>
							<strong className="text-foreground">Customer contact lists:</strong> Subscriber emails, first names, tags, custom fields, consent source timestamps, and delivery/open/click/unsubscribe events. Customers act as data controllers; {APP_NAME} acts as data processor.
						</li>
						<li>
							<strong className="text-foreground">Waitlist &amp; appeal forms:</strong> Email address, optional current newsletter tool, and appeal notes submitted on public forms.
						</li>
					</ul>
				</Section>

				<Section title="2. Infrastructure & Sub-processors">
					<div className="mt-2 overflow-hidden rounded-2xl border border-border/70">
						<table className="w-full text-left text-xs sm:text-sm">
							<thead className="bg-secondary/60 text-foreground">
								<tr>
									<th className="px-4 py-2.5 font-semibold">Provider</th>
									<th className="px-4 py-2.5 font-semibold">Purpose</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-border/70">
								{SUBPROCESSORS.map((row) => (
									<tr key={row.name}>
										<td className="px-4 py-2.5 font-medium text-foreground">{row.name}</td>
										<td className="px-4 py-2.5 text-muted-foreground">{row.purpose}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</Section>

				<Section title="3. Global Suppression & Retention">
					<p>
						We store essential session cookies needed for sign-in and workspace preferences. Hard bounces and spam-trap records are hashed and retained across workspaces to protect deliverability. Account deletion removes workspace data cleanly after the 30-day restore grace window.
					</p>
				</Section>

				<Section title="4. Regional Rights (DPDP Act, GDPR, CCPA, CASL)">
					<p>
						Depending on your region (including India&apos;s DPDP Act 2023, EU/UK GDPR, California CCPA/CPRA, and Canada&apos;s PIPEDA/CASL), you and your subscribers have rights to access, export, correct, or delete personal data. Workspaces support self-serve CSV export at all times, and account owners can trigger account deletion from{" "}
						<Link href="/account" className="font-medium text-brand underline underline-offset-4">
							/account
						</Link>
						.
					</p>
				</Section>

				<Section title="5. Grievance & Privacy Contact">
					<p>
						To submit a privacy, data-processing, or deletion inquiry, contact{" "}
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
