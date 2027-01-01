import "server-only";

// Provider-agnostic Cloudflare Turnstile verification for public signup/waitlist endpoints (C15).
// Gracefully skips verification when TURNSTILE_SECRET_KEY is unset so local dev & tests run smoothly.
const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export function isCaptchaConfigured(env = process.env) {
	return Boolean(env.TURNSTILE_SECRET_KEY?.trim());
}

export async function verifyCaptchaToken({ token, ip = null, env = process.env, fetchImpl = fetch }) {
	const secret = env.TURNSTILE_SECRET_KEY?.trim();
	if (!secret) return { ok: true, skipped: true };

	const responseToken = String(token ?? "").trim();
	if (!responseToken) {
		return { ok: false, error: "Please complete the verification check and try again." };
	}

	try {
		const body = new URLSearchParams({ secret, response: responseToken });
		if (ip && ip !== "unknown") body.set("remoteip", ip);
		const res = await fetchImpl(TURNSTILE_VERIFY_URL, {
			method: "POST",
			headers: { "content-type": "application/x-www-form-urlencoded" },
			body: body.toString(),
			signal: AbortSignal.timeout(8_000),
		});
		const data = await res.json().catch(() => null);
		if (res.ok && data?.success) return { ok: true, skipped: false };
		return { ok: false, error: "Verification check failed. Please refresh and try again." };
	} catch {
		return { ok: false, error: "Verification service unavailable. Please try again in a moment." };
	}
}
