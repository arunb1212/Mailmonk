import { notFound } from "next/navigation";
import FormBuilderWorkspace from "@/components/FormBuilderWorkspace";
import { findOwnerEmail } from "@/lib/accounts";
import { runAction } from "@/lib/actions/run-action";
import { getAppUrl, isSendingEnabled } from "@/lib/config";
import { connectDb } from "@/lib/db";
import { findInNewsletters, openNewsletter, requireRole } from "@/lib/selected-newsletter";
import Form from "@/models/Form";

export const metadata = { title: "Form" };

export default async function FormDetailPage({ params }) {
	const [{ id }, view] = await Promise.all([params, requireRole("admin"), connectDb()]);
	const found = await findInNewsletters(view, Form, id);
	if (!found || found.deletedAt) notFound();
	openNewsletter(view, found.newsletterId, `/forms/${id}`);

	const { account, user } = view;
	const [form, inbox, ownerEmail] = await Promise.all([
		runAction("get_form", { account, user, input: { id }, via: "dashboard" }),
		runAction("list_form_submissions", { account, user, input: { id }, via: "dashboard" }),
		findOwnerEmail(account._id),
	]);

	return (
		<FormBuilderWorkspace
			form={form}
			initialSubmissions={inbox.submissions}
			initialNextCursor={inbox.nextCursor}
			appUrl={getAppUrl()}
			ownerEmail={ownerEmail}
			isSendingEnabled={isSendingEnabled()}
		/>
	);
}
