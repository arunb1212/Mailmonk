import Link from "next/link";
import { ChevronRight, ClipboardList, Plus } from "lucide-react";
import BadgeStatus from "@/components/BadgeStatus";
import DialogNewForm from "@/components/DialogNewForm";
import HeaderPage from "@/components/HeaderPage";
import StateEmpty from "@/components/StateEmpty";
import { Button } from "@/components/ui/button";
import { runAction } from "@/lib/actions/run-action";
import { getSharedDomain } from "@/lib/config";
import { formatNumber } from "@/lib/format";
import { findAccountDomains } from "@/lib/sender";
import { requireRole } from "@/lib/selected-newsletter";

export const metadata = { title: "Forms" };

// Custom forms (C17): Web3Forms-style forms with custom fields, hosted/embed endpoints, alert emails, and inbox.
export default async function FormsPage() {
	const { user, account, ownAccount, selected } = await requireRole("admin");
	const newsletterId = selected ? String(selected._id) : null;
	const [formsResult, domains] = await Promise.all([
		newsletterId
			? runAction("list_forms", { account, user, input: { newsletter: newsletterId }, via: "dashboard" })
			: { forms: [] },
		newsletterId || getSharedDomain() ? [] : findAccountDomains(ownAccount._id),
	]);
	const { forms } = formsResult;
	const canAutoCreate = Boolean(newsletterId || getSharedDomain() || domains.length > 0);

	const newForm = (
		<DialogNewForm newsletterId={newsletterId} canAutoCreate={canAutoCreate}>
			<Button>
				<Plus data-icon="inline-start" />
				New form
			</Button>
		</DialogNewForm>
	);

	return (
		<>
			<HeaderPage title="Forms">{forms.length > 0 && newForm}</HeaderPage>

			{forms.length === 0 ? (
				<StateEmpty icon={ClipboardList} title="No custom forms yet">
					<p className="max-w-md text-sm text-pretty text-muted-foreground">
						Design contact, lead, or feedback forms and connect them to any website via HTML form POST, API fetch, or iframe embed. View every submission here and send alerts or replies automatically.
					</p>
					{newForm}
				</StateEmpty>
			) : (
				<ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
					{forms.map((form, index) => (
						<li key={form.id} style={{ "--stagger": index }} className="animate-enter">
							<CardForm form={form} />
						</li>
					))}
				</ul>
			)}
		</>
	);
}

function CardForm({ form }) {
	const { stats } = form;
	return (
		<Link
			href={`/forms/${form.id}`}
			className="group flex h-full flex-col gap-4 rounded-2xl bg-card p-5 shadow-border outline-none transition-[background-color,box-shadow,scale] duration-150 ease-out hover:bg-muted/30 hover:shadow-border-hover focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.99]"
		>
			<span className="flex flex-col gap-1.5">
				<span className="flex items-center justify-between gap-2">
					<span className="truncate font-medium">{form.name}</span>
					<span className="flex shrink-0 items-center gap-1.5">
						{stats.unread > 0 && (
							<span className="rounded-full bg-brand/15 px-2 py-0.5 text-xs font-medium text-brand-deep dark:text-brand tabular-nums">
								{formatNumber(stats.unread)} new
							</span>
						)}
						<BadgeStatus status={form.enabled ? "active" : "off"} label={form.enabled ? "Active" : "Off"} />
						<ChevronRight
							aria-hidden="true"
							className="size-4 text-muted-foreground transition-transform duration-150 ease-out group-hover:translate-x-0.5"
						/>
					</span>
				</span>
				<span className="truncate font-mono text-xs text-muted-foreground">/api/forms/{form.accessKey}</span>
			</span>
			<span className="mt-auto grid grid-cols-3 gap-3 tabular-nums">
				<Count label="Submissions" value={stats.total} />
				<Count label="Unread" value={stats.unread} />
				<Count label="Fields" value={form.fields?.length ?? 0} />
			</span>
		</Link>
	);
}

function Count({ label, value }) {
	return (
		<span className="flex flex-col">
			<span className="text-lg leading-tight font-semibold tracking-tight">{formatNumber(value)}</span>
			<span className="text-xs text-muted-foreground">{label}</span>
		</span>
	);
}
