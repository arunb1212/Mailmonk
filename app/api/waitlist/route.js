import { NextResponse } from "next/server";
import { verifyCaptchaToken } from "@/lib/captcha";
import { APP_NAME } from "@/lib/config";
import { connectDb } from "@/lib/db";
import { canSendPlatformEmail, sendPlatformEmail } from "@/lib/platform-email";
import { getClientIp, isRateLimited } from "@/lib/rate-limit";
import { normalizeEmail } from "@/lib/validation";
import WaitlistEntry from "@/models/WaitlistEntry";

export const dynamic = "force-dynamic";

const WAITLIST_PER_IP = { name: "waitlist-ip", limit: 8, window: "15 m" };
const WAITLIST_PER_EMAIL = { name: "waitlist-email", limit: 3, window: "15 m" };
const MAX_TOOL_LENGTH = 80;

export async function POST(request) {
	const body = await request.json().catch(() => null);
	if (!body || typeof body !== "object") {
		return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
	}

	// Honeypot field: bots filling the hidden "website" field get a silent 200 without storing or emailing.
	if (String(body.website ?? "").trim()) {
		return NextResponse.json({ ok: true, message: `You're on the ${APP_NAME} waitlist.` });
	}

	const email = normalizeEmail(body.email);
	if (!email) {
		return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
	}

	if (body.consent !== true && body.consent !== "true" && body.consent !== "on") {
		return NextResponse.json({ error: "Please agree to receive a beta invite email" }, { status: 400 });
	}

	const ip = getClientIp(request.headers);
	if ((await isRateLimited({ ...WAITLIST_PER_IP, key: ip })) || (await isRateLimited({ ...WAITLIST_PER_EMAIL, key: email }))) {
		return NextResponse.json({ error: "Too many waitlist requests. Please try again in 15 minutes." }, { status: 429 });
	}

	const captcha = await verifyCaptchaToken({ token: body.captchaToken, ip });
	if (!captcha.ok) {
		return NextResponse.json({ error: captcha.error }, { status: 400 });
	}

	const currentTool = String(body.currentTool ?? "").trim().slice(0, MAX_TOOL_LENGTH) || undefined;
	await connectDb();

	const existing = await WaitlistEntry.findOne({ email }).select({ _id: 1 }).lean();
	if (existing) {
		if (currentTool) {
			await WaitlistEntry.updateOne({ _id: existing._id }, { $set: { currentTool } });
		}
		return NextResponse.json({ ok: true, alreadyJoined: true, message: `You're already on the ${APP_NAME} waitlist. We'll email you when your invite is ready.` });
	}

	await WaitlistEntry.create({
		email,
		...(currentTool && { currentTool }),
		consent: true,
		source: "landing",
	});

	if (canSendPlatformEmail()) {
		sendPlatformEmail({
			to: email,
			subject: `You're on the ${APP_NAME} beta waitlist`,
			text: [
				`Thanks for requesting early access to ${APP_NAME}.`,
				currentTool ? `We noted you're currently using ${currentTool}.` : null,
				"We review waitlist requests regularly and will email you as soon as your workspace is approved.",
			]
				.filter(Boolean)
				.join("\n\n"),
		}).catch((error) => console.error("[waitlist] Confirmation email failed:", error.message));
	}

	return NextResponse.json(
		{ ok: true, alreadyJoined: false, message: `You're on the ${APP_NAME} waitlist. Watch your inbox for an invite.` },
		{ status: 201 }
	);
}
