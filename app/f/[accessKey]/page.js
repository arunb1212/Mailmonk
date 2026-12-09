import { notFound } from "next/navigation";
import FormHostedClient from "@/components/FormHostedClient";
import { getAppUrl } from "@/lib/config";
import { connectDb } from "@/lib/db";
import { getFormPaths } from "@/lib/form-rules";
import { serialize } from "@/lib/serialize";
import Form from "@/models/Form";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
	const { accessKey } = await params;
	await connectDb();
	const form = await Form.findOne({ accessKey: String(accessKey ?? ""), deletedAt: null })
		.select({ name: 1 })
		.setOptions({ crossAccount: true })
		.lean();
	return { title: form?.name ?? "Form" };
}

export default async function HostedFormPage({ params }) {
	const { accessKey } = await params;
	await connectDb();
	const form = await Form.findOne({ accessKey: String(accessKey ?? ""), deletedAt: null, enabled: true })
		.select({ name: 1, accessKey: 1, fields: 1, buttonText: 1, successMessage: 1, redirectUrl: 1 })
		.setOptions({ crossAccount: true })
		.lean();
	if (!form) notFound();

	const endpointUrl = `${getAppUrl()}${getFormPaths(form.accessKey).endpoint}`;
	return (
		<main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-4 py-10">
			<FormHostedClient form={serialize(form)} endpointUrl={endpointUrl} />
		</main>
	);
}
