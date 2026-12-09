import { NextResponse } from "next/server";
import { sendAlert } from "@/lib/alerts";
import { APP_NAME } from "@/lib/config";
import { connectDb } from "@/lib/db";
import { canSendPlatformEmail, sendPlatformEmail } from "@/lib/platform-email";
import { getClientIp, isRateLimited } from "@/lib/rate-limit";
import { isObjectIdString, normalizeEmail } from "@/lib/validation";
import AppealRequest from "@/models/AppealRequest";

export const dynamic = "force-dynamic";

const APPEAL_PER_IP = { name: "appeal-ip", limit: 5, window: "15 m" };
const APPEAL_PER_EMAIL = { name: "appeal-email", limit: 3, window: "15 m" };

export async function POST(request) {
	const body = await request.json().catch(() => null);
	if (!body || typeof body !== "object") {
		return NextResponse.json({ error: "Enter a valid email and explanation" }, { status: 400 });
	}

	// Honeypot field: bots get a silent 200 without storing or emailing.
	if (String(body.website ?? "").trim()) {
		return NextResponse.json({ ok: true, message: "Appeal received. A human reviewer will respond within 1 business day." });
	}

	const email = normalizeEmail(body.email);
	if (!email) {
		return NextResponse.json({ error: "Enter the workspace email address" }, { status: 400 });
	}

	const summary = String(body.summary ?? "").trim();
	if (summary.length < 15) {
		return NextResponse.json({ error: "Please share at least 15 characters explaining what happened or what was fixed" }, { status: 400 });
	}

	const rawAccountId = String(body.accountId ?? "").trim();
	const accountId = rawAccountId && isObjectIdString(rawAccountId) ? rawAccountId : rawAccountId ? rawAccountId.slice(0, 64) : undefined;

	const ip = getClientIp(request.headers);
	if ((await isRateLimited({ ...APPEAL_PER_IP, key: ip })) || (await isRateLimited({ ...APPEAL_PER_EMAIL, key: email }))) {
		return NextResponse.json({ error: "Too many appeal requests. Please wait 15 minutes and try again." }, { status: 429 });
	}

	await connectDb();
	const created = await AppealRequest.create({
		email,
		...(accountId && { accountId }),
		summary: summary.slice(0, 2000),
		status: "pending",
	});

	sendAlert({
		accountId: null,
		key: `appeal:${created._id}`,
		title: "Workspace appeal submitted",
		detail: `Appeal from ${email}${accountId ? ` (account ${accountId})` : ""}: ${summary.slice(0, 240)}`,
		action: "Review in the Appeals queue on /admin.",
		path: "/admin",
		cooldownMinutes: 0,
	}).catch((error) => console.error("[appeal] Admin alert failed:", error.message));

	if (canSendPlatformEmail()) {
		sendPlatformEmail({
			to: email,
			subject: `[${APP_NAME}] Appeal received (${created._id})`,
			text: [
				`We received your ${APP_NAME} workspace appeal (case ${created._id}).`,
				"A human reviewer inspects every appeal within 1 business day and will reply to this email address.",
			].join("\n\n"),
		}).catch((error) => console.error("[appeal] Confirmation email failed:", error.message));
	}

	return NextResponse.json(
		{
			ok: true,
			appealId: String(created._id),
			message: "Appeal submitted. A human reviewer will respond within 1 business day.",
		},
		{ status: 201 }
	);
}
