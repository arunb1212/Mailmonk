import { NextResponse } from "next/server";

const SESSION_COOKIE_NAMES = [
	"better-auth.session_token",
	"__Secure-better-auth.session_token",
	"better-auth.session_data",
	"__Secure-better-auth.session_data",
];

// Clears stale or expired session cookies when / hits AppLayout without an active DB session, then returns to /.
export function GET(request) {
	const response = NextResponse.redirect(new URL("/", request.url));
	for (const name of SESSION_COOKIE_NAMES) {
		response.cookies.delete(name);
	}
	return response;
}
