import { redirect } from "next/navigation";
import { hasActiveSubscription } from "@/lib/account-state";
import { requireAccount } from "@/lib/auth";
import { syncCheckoutSession, syncDodoCheckout } from "@/lib/billing";
import { getBillingProvider, isCloud } from "@/lib/config";
import Account from "@/models/Account";

// Checkout's success URL. The webhook may not have arrived yet, so the session or subscription is read here too.
export async function GET(request) {
	const { account } = await requireAccount();
	if (!isCloud()) redirect("/billing");
	const params = new URL(request.url).searchParams;
	const sessionId = params.get("session_id");
	const subscriptionId = params.get("subscription_id");
	const paymentId = params.get("payment_id");
	const isStripeSession = sessionId?.startsWith("cs_") || (!subscriptionId && !paymentId && getBillingProvider() === "stripe");

	if (isStripeSession && sessionId) {
		try {
			await syncCheckoutSession({ account, sessionId });
		} catch (error) {
			console.error("[billing] Couldn't read the Stripe checkout session:", error.message);
		}
	} else if (subscriptionId || paymentId || sessionId) {
		try {
			await syncDodoCheckout({ account, sessionId, subscriptionId, paymentId });
		} catch (error) {
			console.error("[billing] Couldn't read the Dodo Payments checkout:", error.message);
		}
	}
	const current = await Account.findById(account._id).lean();
	redirect(hasActiveSubscription(current) ? "/" : "/billing?checkout=pending");
}
