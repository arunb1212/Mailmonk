"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { runAccountAction, runDashboardAction, toFormError } from "@/lib/actions/dashboard";
import { getSharedDomain } from "@/lib/config";
import { findAccountDomains } from "@/lib/sender";
import { getSelectedNewsletter, saveSelectedNewsletter } from "@/lib/selected-newsletter";

function refresh(id) {
	revalidatePath("/forms");
	if (id) revalidatePath(`/forms/${id}`);
}

export async function createForm(newsletterId, template, name) {
	let targetId = newsletterId ? String(newsletterId) : "";
	if (!targetId) {
		const view = await getSelectedNewsletter();
		if (view.selected) {
			targetId = String(view.selected._id);
		} else {
			const sharedDomain = getSharedDomain();
			const domains = sharedDomain ? [] : await findAccountDomains(view.ownAccount._id);
			const fromEmail = !sharedDomain && domains[0]?.domain ? `hi@${domains[0].domain}` : undefined;
			const { output: newsletter, failure: nlFailure } = await runAccountAction("create_newsletter", {
				name: "Default workspace",
				...(fromEmail && { fromEmail }),
			});
			if (nlFailure) return toFormError(nlFailure);
			await saveSelectedNewsletter(newsletter.id);
			targetId = String(newsletter.id);
		}
	}
	const { output, failure } = await runDashboardAction("create_form", {
		newsletter: targetId,
		...(template && { template: String(template) }),
		...(name && { name: String(name) }),
	});
	if (failure) return toFormError(failure);
	revalidatePath("/forms");
	redirect(`/forms/${output.id}`);
}

export async function saveForm(id, values) {
	const { output, failure } = await runDashboardAction("update_form", {
		id: String(id),
		...values,
	});
	if (failure) return toFormError(failure);
	refresh(id);
	return { form: output };
}

export async function deleteForm(id) {
	const { failure } = await runDashboardAction("delete_form", { id: String(id) });
	if (failure) return toFormError(failure);
	revalidatePath("/forms");
	redirect("/forms");
}

export async function loadFormSubmissions(id, { status, search, cursor } = {}) {
	const { output, failure } = await runDashboardAction("list_form_submissions", {
		id: String(id),
		...(status && { status: String(status) }),
		...(search && { search: String(search) }),
		...(cursor && { cursor: String(cursor) }),
	});
	if (failure) return toFormError(failure);
	return output;
}

export async function setFormSubmissionStatus(id, submissionId, status) {
	const { output, failure } = await runDashboardAction("update_form_submission_status", {
		id: String(id),
		submissionId: String(submissionId),
		status,
	});
	if (failure) return toFormError(failure);
	refresh(id);
	return { submission: output };
}

export async function deleteFormSubmission(id, submissionId) {
	const { failure } = await runDashboardAction("delete_form_submission", {
		id: String(id),
		submissionId: String(submissionId),
	});
	if (failure) return toFormError(failure);
	refresh(id);
	return { ok: true };
}

export async function replyFormSubmission(id, submissionId, { subject, body }) {
	const { output, failure } = await runDashboardAction("reply_form_submission", {
		id: String(id),
		submissionId: String(submissionId),
		subject: String(subject ?? ""),
		body: String(body ?? ""),
	});
	if (failure) return toFormError(failure);
	refresh(id);
	return { submission: output };
}
