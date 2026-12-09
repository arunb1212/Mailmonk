import { NextResponse } from "next/server";
import { scopedNewsletter } from "@/lib/account-scope";
import { connectDb } from "@/lib/db";
import { buildSubmissionsCsv } from "@/lib/forms";
import { getSelectedNewsletter } from "@/lib/selected-newsletter";
import { hasRole } from "@/lib/team-rules";
import { isObjectIdString } from "@/lib/validation";
import Form from "@/models/Form";

export const dynamic = "force-dynamic";

export async function GET(_request, { params }) {
	const { id } = await params;
	if (!isObjectIdString(String(id ?? ""))) return new NextResponse("Not found", { status: 404 });
	const view = await getSelectedNewsletter();
	if (!hasRole(view.role, "admin")) return new NextResponse("Forbidden", { status: 403 });

	await connectDb();
	const form = await Form.findOne(scopedNewsletter(view.account, { _id: id, deletedAt: null })).lean();
	if (!form) return new NextResponse("Not found", { status: 404 });

	const csv = await buildSubmissionsCsv(view.account, form);
	const safeName = String(form.name || "form")
		.toLowerCase()
		.replace(/[^a-z0-9-]+/g, "-")
		.replace(/^-|-$/g, "") || "form";

	return new NextResponse(csv, {
		headers: {
			"Content-Type": "text/csv; charset=utf-8",
			"Content-Disposition": `attachment; filename="${safeName}-submissions.csv"`,
			"Cache-Control": "no-store",
		},
	});
}
