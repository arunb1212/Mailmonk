import { NextResponse } from "next/server";
import { getAppUrl } from "@/lib/config";

const SESSION_COOKIE_NAMES = [
	"better-auth.session_token",
	"__Secure-better-auth.session_token",
	"better-auth.session_data",
	"__Secure-better-auth.session_data",
];

// Clears stale or expired session cookies when / hits AppLayout without an active DB session, then returns to /.
export function GET() {
	const response = NextResponse.redirect(new URL("/", getAppUrl()));
	response.headers.set("Cache-Control", "no-store");
	for (const name of SESSION_COOKIE_NAMES) {
		response.cookies.set(name, "", {
			path: "/",
			maxAge: 0,
			httpOnly: true,
			sameSite: "lax",
			secure: name.startsWith("__Secure-"),
		});
	}
	return response;
}
