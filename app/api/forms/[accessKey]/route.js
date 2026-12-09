import { after } from "next/server";
import { getAppUrl } from "@/lib/config";
import { readCountry } from "@/lib/countries";
import { getFormPaths } from "@/lib/form-rules";
import { processFormSubmission } from "@/lib/forms";
import { getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const CORS_HEADERS = {
	"access-control-allow-origin": "*",
	"access-control-allow-methods": "POST, OPTIONS",
	"access-control-allow-headers": "content-type, accept",
	"access-control-max-age": "86400",
};

export function OPTIONS() {
	return new Response(null, { status: 204, headers: CORS_HEADERS });
}

async function parseBody(request) {
	try {
		const contentType = String(request.headers.get("content-type") ?? "").toLowerCase();
		if (contentType.includes("application/json")) return await request.json();
		if (contentType.includes("application/x-www-form-urlencoded") || contentType.includes("multipart/form-data")) {
			const formData = await request.formData();
			const out = {};
			for (const [key, value] of formData.entries()) {
				if (typeof value !== "string") continue;
				if (Object.hasOwn(out, key)) {
					out[key] = Array.isArray(out[key]) ? [...out[key], value] : [out[key], value];
				} else {
					out[key] = value;
				}
			}
			return out;
		}
		return await request.json().catch(() => null);
	} catch {
		return null;
	}
}

function prefersJson(request) {
	const accept = String(request.headers.get("accept") ?? "").toLowerCase();
	const contentType = String(request.headers.get("content-type") ?? "").toLowerCase();
	return accept.includes("application/json") || contentType.includes("application/json");
}

function redirectToDone(request, accessKey, params) {
	const url = new URL(getFormPaths(accessKey).done, getAppUrl());
	for (const [key, value] of Object.entries(params)) {
		if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
	}
	return new Response(null, { status: 303, headers: { ...CORS_HEADERS, location: url.toString() } });
}

// Public Web3Forms-compatible POST endpoint for both hosted /f/<key> forms and external HTML/JS forms.
export async function POST(request, { params }) {
	const { accessKey } = await params;
	const rawBody = await parseBody(request);
	const wantsJson = prefersJson(request);

	const result = await processFormSubmission({
		accessKey,
		rawBody,
		ip: getClientIp(request.headers),
		originHeader: request.headers.get("origin"),
		refererHeader: request.headers.get("referer"),
		country: readCountry(request.headers),
	});

	if (!result.ok) {
		if (!wantsJson) {
			return redirectToDone(request, accessKey, { error: result.error });
		}
		return Response.json({ ok: false, error: result.error }, { status: result.status, headers: CORS_HEADERS });
	}

	if (result.runPostSubmit) {
		after(() =>
			result.runPostSubmit().catch((error) => console.error("[forms] Post-submit tasks failed:", error.message))
		);
	}

	if (!wantsJson) {
		if (result.redirectUrl) {
			return new Response(null, { status: 303, headers: { ...CORS_HEADERS, location: result.redirectUrl } });
		}
		return redirectToDone(request, accessKey, { message: result.message });
	}

	return Response.json(
		{
			ok: true,
			message: result.message,
			...(result.submission && { id: String(result.submission._id) }),
		},
		{ status: result.status ?? 200, headers: CORS_HEADERS }
	);
}
