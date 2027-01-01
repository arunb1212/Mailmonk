import { handleDodoEvent } from "@/lib/billing";
import { isCloud } from "@/lib/config";
import { isDodoConfigured, unwrapDodoWebhook } from "@/lib/dodo";
import { sendAlert } from "@/lib/alerts";
import { siteExtensions } from "@/lib/site-extensions";

function reply(status, body) {
	return Response.json(body, { status });
}

// Dodo Payments webhooks: verifies the Standard Webhooks signature and updates the account's plan and period.
export async function POST(request) {
	if (!isCloud()) return reply(404, { error: "Billing is off on this server" });
	const secret = String(process.env.DODO_PAYMENTS_WEBHOOK_KEY ?? "").trim();
	if (!secret || !isDodoConfigured()) return reply(503, { error: "Dodo Payments webhooks are not configured" });

	const body = await request.text();
	let event;
	try {
		event = unwrapDodoWebhook(body, request.headers);
	} catch (error) {
		return reply(400, { error: error.message });
	}

	try {
		const billing = await handleDodoEvent(event);
		const hookResult = siteExtensions.onDodoEvent ? await siteExtensions.onDodoEvent(event) : {};
		return reply(200, { received: true, ...billing, ...hookResult });
	} catch (error) {
		console.error(`[dodo-webhook] ${event.type} failed:`, error);
		await sendAlert({
			accountId: null,
			key: `dodo-webhook-failed:${event.type}`,
			title: "Dodo Payments event not handled",
			detail: `${event.type}: ${error.message}.`,
			action: "Look at the event in Dodo Payments and resend it once the error is sorted.",
			link: "https://app.dodopayments.com/developer/webhooks",
		}).catch((alertError) => console.error("[dodo-webhook] Failed to send admin alert:", alertError.message));
		return reply(500, { error: "Failed to process webhook" });
	}
}
