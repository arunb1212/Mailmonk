import { NextResponse } from "next/server";
import { listAdminAuditLogs } from "@/lib/admin-audit";
import { requireAdminApi } from "@/lib/auth";
import { serialize } from "@/lib/serialize";

export const dynamic = "force-dynamic";

const NOT_FOUND = { error: "Not found" };

export async function GET(request) {
	const admin = await requireAdminApi();
	if (!admin) return NextResponse.json(NOT_FOUND, { status: 404 });

	const url = new URL(request.url);
	const limit = Number(url.searchParams.get("limit")) || 50;
	const targetId = url.searchParams.get("targetId") || undefined;
	const logs = await listAdminAuditLogs({ limit, targetId });
	return NextResponse.json({ logs: serialize(logs) });
}
