import Link from "next/link";
import { APP_NAME, SUPPORT_EMAIL } from "@/lib/config";
import { SOURCE_URL, getPageMetadata } from "@/lib/site";

export const metadata = getPageMetadata({
	title: "Terms of Service (Draft)",
	description: `Draft Terms of Service governing access to and use of ${APP_NAME}. Pending legal review.`,
	path: "/terms",
});

export default function TermsPage() {
	return (
		<main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 pt-10 pb-20 sm:px-6 lg:px-8">
			<div className="flex flex-col gap-3 rounded-3xl bg-card p-6 shadow-border sm:p-8">
				<span className="w-fit rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
					Draft · Subject to Legal Review
				</span>
				<h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">{APP_NAME} Terms of Service</h1>
				<p className="text-sm text-muted-foreground">
					These draft terms outline how {APP_NAME} operates during private beta and ahead of general availability. Final terms will be reviewed by legal counsel prior to public billing launch.
				</p>
			</div>

			<div className="flex flex-col gap-6 rounded-3xl bg-card p-6 text-sm leading-relaxed text-foreground/90 shadow-border sm:p-8">
				<Section title="1. Service Overview">
					<p>
						{APP_NAME} provides tools to manage email subscriber lists, design and send newsletters, verify sender domains, host newsletter archives, and connect automated workflows via REST API and MCP. During private beta, workspace creation is restricted to approved allowlist accounts.
					</p>
				</Section>

				<Section title="2. Accounts & Access Control">
					<p>
						You must provide accurate contact information, keep your sign-in credentials and API keys confidential, and remain responsible for activity carried out under your workspace or team seats. Admins may set manual beta limits or pause access if abuse signals occur.
					</p>
				</Section>

				<Section title="3. Acceptable Use & Anti-Spam Compliance">
					<p>
						Sending unsolicited bulk email (spam), using purchased/scraped lists, or violating our{" "}
						<Link href="/aup" className="font-medium text-brand underline underline-offset-4">
							Acceptable Use Policy
						</Link>{" "}
						is strictly prohibited. Every marketing email must carry accurate sender details, physical postal address, and a working one-click unsubscribe link.
					</p>
				</Section>

				<Section title="4. Beta Usage, Credits & Refunds">
					<p>
						Approved beta workspaces are billed only as separately agreed via invoice or future prepaid credit top-ups. We never charge for unsubscribed or globally suppressed contacts. Refund and cancellation policies will be published prior to automated billing launch.
					</p>
				</Section>

				<Section title="5. Suspension, Data Export & Appeals">
					<p>
						If a workspace exceeds bounce or spam complaint thresholds, or violates our Acceptable Use Policy, {APP_NAME} may issue a warning, pause sending, or suspend the account. Even while paused or suspended, you retain access to export your contacts and campaign data, and you may submit an appeal at{" "}
						<Link href="/appeal" className="font-medium text-brand underline underline-offset-4">
							/appeal
						</Link>{" "}
						without signing in.
					</p>
				</Section>

				<Section title="6. Customer Data Ownership & Open-Source License">
					<p>
						You retain all rights to your subscriber lists and newsletter content. {APP_NAME} is built on AGPL-3.0 open-source software, and corresponding source code is available at{" "}
						<a href={SOURCE_URL} target="_blank" rel="noopener" className="font-medium text-brand underline underline-offset-4">
							{SOURCE_URL}
						</a>
						.
					</p>
				</Section>

				<Section title="7. Limitation of Liability & Governing Law">
					<p>
						To the maximum extent permitted by applicable law, the beta service is provided &ldquo;as is&rdquo; without warranties of uninterrupted delivery. Governing law and jurisdiction clauses will be finalized with legal counsel before public launch.
					</p>
				</Section>

				<Section title="8. Contact">
					<p>
						Questions about these draft terms can be sent to{" "}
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
