import { NextResponse } from "next/server";
import { getAccountStatus } from "@/lib/account-state";
import { listAccountsForAdmin } from "@/lib/accounts";
import { adminBlockAccount, adminSaveAccountMeta, adminUnblockAccount } from "@/lib/admin-ops";
import { requireAdminApi } from "@/lib/auth";
import { serialize } from "@/lib/serialize";

export const dynamic = "force-dynamic";

const NOT_FOUND = { error: "Not found" };

function parseLimit(raw, fallback = 50, max = 100) {
	const parsed = Number(raw);
	return Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, max) : fallback;
}

export async function GET(request) {
	const admin = await requireAdminApi();
	if (!admin) return NextResponse.json(NOT_FOUND, { status: 404 });

	const url = new URL(request.url);
	const search = String(url.searchParams.get("q") ?? "").trim().slice(0, 100);
	const limit = parseLimit(url.searchParams.get("limit"), 50, 100);
	const accounts = await listAccountsForAdmin({ search: search || undefined, limit });

	const workspaces = accounts.map((account) => ({
		...serialize(account),
		computedStatus: getAccountStatus(account),
	}));
	return NextResponse.json({ workspaces });
}

export async function POST(request) {
	const admin = await requireAdminApi();
	if (!admin) return NextResponse.json(NOT_FOUND, { status: 404 });

	const body = await request.json().catch(() => null);
	if (!body || typeof body !== "object") {
		return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
	}

	const action = String(body.action ?? "").trim();
	const accountId = String(body.accountId ?? "").trim();

	if (action === "block" || action === "pause") {
		const result = await adminBlockAccount({ admin, accountId, reason: body.reason });
		return NextResponse.json(result, { status: result.ok ? 200 : 400 });
	}
	if (action === "unblock" || action === "resume") {
		const result = await adminUnblockAccount({ admin, accountId });
		return NextResponse.json(result, { status: result.ok ? 200 : 400 });
	}
	if (action === "meta" || action === "update") {
		const result = await adminSaveAccountMeta({
			admin,
			accountId,
			planLabel: body.planLabel,
			adminNotes: body.adminNotes,
		});
		return NextResponse.json(result, { status: result.ok ? 200 : 400 });
	}

	return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
