"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { runDashboardAction, toFormError } from "@/lib/actions/dashboard";

function refresh(id) {
	revalidatePath("/forms");
	if (id) revalidatePath(`/forms/${id}`);
}

export async function createForm(newsletterId, template, name) {
	const { output, failure } = await runDashboardAction("create_form", {
		...(newsletterId && { newsletter: String(newsletterId) }),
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
