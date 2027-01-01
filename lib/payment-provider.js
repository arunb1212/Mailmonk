import "server-only";
import { getBillingProvider } from "@/lib/config";
import {
	createDodoCheckoutSession,
	createDodoPortalSession,
	findDodoPlansOnSale,
	hasDodoProductId,
	isDodoConfigured,
} from "@/lib/dodo";
import {
	createCheckoutSession as createStripeCheckoutSession,
	createPortalSession as createStripePortalSession,
	findPlansOnSale as findStripePlansOnSale,
	isStripeConfigured,
} from "@/lib/stripe";

export function getActiveBillingProvider(env = process.env) {
	const provider = getBillingProvider(env);
	return provider === "stripe" ? "stripe" : "dodo";
}

export function getAccountBillingProvider(account, env = process.env) {
	if (account?.billingProvider === "dodo" || account?.billingProvider === "stripe") return account.billingProvider;
	if (account?.dodoSubscriptionId || account?.dodoCustomerId) return "dodo";
	if (account?.stripeSubscriptionId || account?.stripeCustomerId) return "stripe";
	return getActiveBillingProvider(env);
}

export function hasBillingCustomer(account) {
	return Boolean(account?.dodoCustomerId || account?.stripeCustomerId);
}

export function isBillingConfigured(env = process.env, account = null) {
	const provider = account ? getAccountBillingProvider(account, env) : getActiveBillingProvider(env);
	return provider === "stripe" ? isStripeConfigured() : isDodoConfigured(env);
}

export function isAnyBillingConfigured(env = process.env) {
	return isDodoConfigured(env) || isStripeConfigured();
}

export async function findPlansOnSale(provider = getActiveBillingProvider()) {
	return provider === "stripe" ? findStripePlansOnSale() : findDodoPlansOnSale();
}

export async function isPlanAvailableForInterval(planId, interval, provider = getActiveBillingProvider()) {
	if (provider === "stripe") return (await findStripePlansOnSale()).some(({ id }) => id === planId);
	return hasDodoProductId(planId, interval);
}

export async function createCheckoutSession({ account, user, planId, interval, attribution = {} }) {
	const provider = getActiveBillingProvider();
	return provider === "stripe"
		? createStripeCheckoutSession({ account, user, planId, interval, attribution })
		: createDodoCheckoutSession({ account, user, planId, interval, attribution });
}

export async function createPortalSession({ account, planId, interval }) {
	const provider = getAccountBillingProvider(account);
	return provider === "stripe"
		? createStripePortalSession({ account, planId, interval })
		: createDodoPortalSession({ account });
}
