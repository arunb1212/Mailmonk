import { NextResponse } from "next/server";
import { adminAddAllowlist, adminRemoveAllowlist } from "@/lib/admin-ops";
import { listAllowlistEntries } from "@/lib/allowlist";
import { requireAdminApi } from "@/lib/auth";
import { getAdminEmails, getAllowedEmails } from "@/lib/config";
import { serialize } from "@/lib/serialize";

export const dynamic = "force-dynamic";

const NOT_FOUND = { error: "Not found" };

export async function GET() {
	const admin = await requireAdminApi();
	if (!admin) return NextResponse.json(NOT_FOUND, { status: 404 });

	const entries = await listAllowlistEntries();
	return NextResponse.json({
		entries: serialize(entries),
		envAllowed: getAllowedEmails(),
		envAdmins: getAdminEmails(),
	});
}

export async function POST(request) {
	const admin = await requireAdminApi();
	if (!admin) return NextResponse.json(NOT_FOUND, { status: 404 });

	const body = await request.json().catch(() => null);
	if (!body || typeof body !== "object") {
		return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
	}

	const result = await adminAddAllowlist({ admin, email: body.email, note: body.note });
	if (result.error) return NextResponse.json(result, { status: 400 });
	return NextResponse.json({ entry: serialize(result.entry), created: result.created }, { status: result.created ? 201 : 200 });
}

export async function DELETE(request) {
	const admin = await requireAdminApi();
	if (!admin) return NextResponse.json(NOT_FOUND, { status: 404 });

	const url = new URL(request.url);
	let target = url.searchParams.get("id") ?? url.searchParams.get("email");
	if (!target) {
		const body = await request.json().catch(() => null);
		target = body?.id ?? body?.email;
	}
	const result = await adminRemoveAllowlist({ admin, target });
	if (result.error) return NextResponse.json(result, { status: 404 });
	return NextResponse.json({ ok: true, removed: serialize(result.removed) });
}
