"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { runAccountAction, toBillingError } from "@/lib/actions/dashboard";
import { requireAccount } from "@/lib/auth";
import { cancelBillingOneClick, requestCreditRefund } from "@/lib/refunds";

// The billing page says it itself when the input was wrong or billing is off on this server.
const BILLING_PAGE_CODES = new Set(["validation_failed", "billing_off"]);

// Without a paid plan: Stripe Checkout. With one: Stripe's page to confirm the change.
export async function choosePlan(formData) {
	const interval = formData.get("interval") === "year" ? "year" : "month";
	const { output, failure } = await runAccountAction("change_plan", { plan: String(formData.get("plan") ?? ""), interval });
	if (BILLING_PAGE_CODES.has(failure?.code)) redirect("/billing");
	redirect(failure ? `/billing?interval=${interval}&error=${toBillingError(failure)}` : output.url);
}

export async function openBillingPortal() {
	const { output, failure } = await runAccountAction("open_billing_portal", {});
	if (failure) redirect(failure.code === "conflict" || BILLING_PAGE_CODES.has(failure.code) ? "/billing" : `/billing?error=${toBillingError(failure)}`);
	redirect(output.url);
}

// One-click cancellation without a retention maze (C10).
export async function oneClickCancelAction() {
	const { account, user } = await requireAccount();
	const result = await cancelBillingOneClick({ accountId: account._id, actor: user.email });
	if (result.ok) {
		revalidatePath("/billing");
		revalidatePath("/account");
	}
	return result;
}

// Pro-rated unused prepaid credit refund request (C10).
export async function requestRefundAction({ credits, currency, reason }) {
	const { account, user } = await requireAccount();
	const result = await requestCreditRefund({
		accountId: account._id,
		requestedBy: user.email,
		credits,
		currency,
		reason,
	});
	if (result.ok) {
		revalidatePath("/billing");
		revalidatePath("/admin");
	}
	return result;
}
