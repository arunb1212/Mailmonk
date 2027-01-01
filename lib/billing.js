import "server-only";
import { hasActiveSubscription, isPaidStatus } from "@/lib/account-state";
import { sendAlert } from "@/lib/alerts";
import { revalidateArchive } from "@/lib/archive-data";
import { connectDb } from "@/lib/db";
import { formatUsdCents } from "@/lib/format";
import { findDodoProductId, getDodo, parseDodoProductId } from "@/lib/dodo";
import { hasActiveFreePlan, isOnFreePlan, getPlan, parseLookupKey, readInterval } from "@/lib/plans";
import { syncSharedSenders } from "@/lib/shared-sender";
import { siteExtensions } from "@/lib/site-extensions";
import { getStripe } from "@/lib/stripe";
import { getTenant, provisionTenantQuietly } from "@/lib/tenants";
import { startFreePlanUsage, startUsagePeriod } from "@/lib/usage-period";
import { isObjectIdString } from "@/lib/validation";
import Account from "@/models/Account";

function stripeId(value) {
	return typeof value === "string" ? value : (value?.id ?? null);
}

function toDate(seconds) {
	return seconds ? new Date(seconds * 1000) : null;
}

function toIsoDate(value) {
	if (!value) return null;
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? null : date;
}

// The accountId our checkout puts in metadata, else the provider ids already stored on the account.
async function findAccountFor({ accountId, subscriptionId, customerId, provider = "stripe" }) {
	if (isObjectIdString(accountId)) {
		const account = await Account.findById(accountId).lean();
		if (account) return account;
	}
	const subField = provider === "dodo" ? "dodoSubscriptionId" : "stripeSubscriptionId";
	const cusField = provider === "dodo" ? "dodoCustomerId" : "stripeCustomerId";
	if (subscriptionId) {
		const account = await Account.findOne({ [subField]: subscriptionId }).lean();
		if (account) return account;
	}
	return customerId ? Account.findOne({ [cusField]: customerId }).lean() : null;
}

// Mirrors a subscription, as Stripe has it now, on its account. An older subscription ending never
// cancels the current one.
export async function applySubscription(account, subscription) {
	const isCurrent = !account.stripeSubscriptionId || account.stripeSubscriptionId === subscription.id;
	const grantsAccess = isPaidStatus(subscription.status);
	if (!isCurrent && !grantsAccess) return { ignored: "an older subscription" };

	// Since API version 2025-03-31, the period lives on the subscription's items.
	const item = subscription.items?.data?.[0];
	const price = parseLookupKey(item?.price?.lookup_key);
	if (!price) console.error(`[billing] ${subscription.id} has a price with an unknown lookup key: ${item?.price?.lookup_key}`);
	const periodStart = toDate(item?.current_period_start ?? subscription.current_period_start);
	const periodEnd = toDate(item?.current_period_end ?? subscription.current_period_end);
	const cancelAt = toDate(subscription.cancel_at) ?? (subscription.cancel_at_period_end ? periodEnd : null);
	// A first plan, a new one after a canceled one, or one after a free plan, which pays nothing: the month starts
	// now. Renewals wait for invoice.paid, and nothing starts while billing is paused (lib/billing-pause.js): Stripe
	// voids those periods' invoices.
	const paidThrough = account.usage?.paidThrough;
	const isBillingPaused = Boolean(subscription.pause_collection || account.billingPausedAt);
	const startsUsage = grantsAccess && !isBillingPaused && periodStart && periodEnd && (!paidThrough || paidThrough < periodStart);
	// A paid plan ending hands over to a free plan still running, with the free plan's months.
	const startsFreeUsage = !grantsAccess && isPaidStatus(account.subscriptionStatus) && hasActiveFreePlan(account);

	await Account.updateOne(
		{ _id: account._id },
		{
			$set: {
				billingProvider: "stripe",
				stripeCustomerId: stripeId(subscription.customer),
				stripeSubscriptionId: subscription.id,
				subscriptionStatus: subscription.status,
				currentPeriodStart: periodStart,
				currentPeriodEnd: periodEnd,
				...(cancelAt && { cancelAt }),
				...(price && { plan: price.plan, interval: price.interval }),
				...(startsUsage && { usage: startUsagePeriod({ start: periodStart, end: periodEnd }) }),
				...(startsFreeUsage && { usage: startFreePlanUsage(account.comp.grantedAt) }),
			},
			...(!cancelAt && { $unset: { cancelAt: 1 } }),
		}
	);
	await applyAccessChange(account, { ...account, subscriptionStatus: subscription.status });
	return { updated: true, status: subscription.status };
}

// A plan starting, paid or free, gets the account its tenant at the email provider, and newsletters set up before it
// their shared address. The archive goes offline when the account loses its plan and comes back with the next one.
async function applyAccessChange(before, after) {
	const hadAccess = hasActiveSubscription(before);
	const hasAccess = hasActiveSubscription(after);
	if (hadAccess !== hasAccess) revalidateArchive();
	if (hasAccess && !getTenant(after)) await provisionTenantQuietly(after._id);
	if (hasAccess && !hadAccess) await syncSharedSenders(after);
}

// A free plan from an admin (account.comp) starts what a paid plan starts, without Stripe. While Stripe bills a plan,
// that one stays in charge with its own month. Giving one again changes its plan and end, and keeps its month.
export async function grantFreePlan({ accountId, plan, until = null, by }) {
	await connectDb();
	const account = await Account.findById(accountId).lean();
	if (!account) return null;
	const now = new Date();
	const current = hasActiveFreePlan(account, now) ? account.comp : null;
	const comp = { plan, grantedAt: current?.grantedAt ?? now, by, ...(until && { until }) };
	const startsUsage = !current && !isPaidStatus(account.subscriptionStatus);
	await Account.updateOne({ _id: account._id }, { $set: { comp, ...(startsUsage && { usage: startFreePlanUsage(now) }) } });
	await applyAccessChange(account, { ...account, comp });
	return comp;
}

// Ending a free plan early works like reaching its end: the data stays, and sending stops unless Stripe bills a plan.
export async function revokeFreePlan(accountId) {
	await connectDb();
	const account = await Account.findById(accountId).lean();
	const now = new Date();
	if (!hasActiveFreePlan(account, now)) return false;
	await Account.updateOne({ _id: account._id }, { $set: { "comp.until": now } });
	await applyAccessChange(account, { ...account, comp: { ...account.comp, until: now } });
	return true;
}

async function handleCheckoutCompleted(session) {
	if (session.mode !== "subscription" || !session.subscription) return { ignored: "not a subscription checkout" };
	const account = await findAccountFor({
		accountId: session.client_reference_id ?? session.metadata?.accountId,
		customerId: stripeId(session.customer),
	});
	if (!account) {
		console.error(`[billing] Checkout ${session.id} has no account`);
		return { ignored: "no account" };
	}
	const subscription = await getStripe().subscriptions.retrieve(stripeId(session.subscription));
	return applySubscription(account, subscription);
}

// Events can arrive out of order, so the subscription is read fresh from Stripe every time.
async function handleSubscriptionChange({ id }) {
	const subscription = await getStripe().subscriptions.retrieve(id);
	const account = await findAccountFor({
		accountId: subscription.metadata?.accountId,
		subscriptionId: subscription.id,
		customerId: stripeId(subscription.customer),
	});
	if (!account) {
		console.error(`[billing] Subscription ${subscription.id} has no account`);
		return { ignored: "no account" };
	}
	return applySubscription(account, subscription);
}

// A paid invoice that pays further than before starts a new period, with the email count at zero. The
// same invoice delivered twice, or a mid-period upgrade, pays no further and changes nothing.
async function handleInvoicePaid(invoice) {
	const details = invoice.parent?.subscription_details;
	const subscriptionId = stripeId(details?.subscription ?? invoice.subscription);
	if (!subscriptionId) return { ignored: "not a subscription invoice" };
	const account = await findAccountFor({
		accountId: details?.metadata?.accountId,
		subscriptionId,
		customerId: stripeId(invoice.customer),
	});
	if (!account) return { ignored: "no account" };
	if (account.stripeSubscriptionId && account.stripeSubscriptionId !== subscriptionId) {
		return { ignored: "an older subscription" };
	}
	// The free plan's months count until a subscription is on again, which starts its own month.
	if (isOnFreePlan(account)) return { ignored: "on a free plan" };

	const periods = (invoice.lines?.data ?? []).map(({ period }) => period).filter((period) => period?.end);
	if (periods.length === 0) return { ignored: "no period" };
	const end = Math.max(...periods.map((period) => period.end));
	const start = Math.min(...periods.filter((period) => period.end === end).map((period) => period.start));
	const usage = startUsagePeriod({ start: toDate(start), end: toDate(end) });
	const { modifiedCount } = await Account.updateOne(
		{ _id: account._id, $or: [{ "usage.paidThrough": null }, { "usage.paidThrough": { $lt: usage.paidThrough } }] },
		{ $set: { usage } }
	);
	return { reset: modifiedCount > 0 };
}

// An early fraud warning: the card's bank says a payment was fraud, and a chargeback usually follows. Refunding it first
// heads the chargeback off, and as "fraudulent" it puts the card and the email on Radar's block lists. The plan it paid
// for ends at once, before a renewal charges the same card. Whether to block the account is the admins' call. Stripe
// retries a failed delivery, and each step checks what's done, so a retry finishes the rest.
async function handleEarlyFraudWarning(warning) {
	const stripe = getStripe();
	const charge = await stripe.charges.retrieve(stripeId(warning.charge));
	const refunds = !charge.refunded && !charge.disputed;
	if (refunds) await stripe.refunds.create({ charge: charge.id, reason: "fraudulent" }, { idempotencyKey: `efw-refund-${warning.id}` });
	const subscriptionId = await findPaidSubscriptionId(charge);
	const account = await findAccountFor({ subscriptionId, customerId: stripeId(charge.customer) });
	const isCurrent = Boolean(subscriptionId) && account?.stripeSubscriptionId === subscriptionId;
	const cancels = isCurrent && isPaidStatus((await stripe.subscriptions.retrieve(subscriptionId)).status);
	if (cancels) {
		await stripe.subscriptions.cancel(subscriptionId, {
			cancellation_details: { comment: "Early fraud warning on a payment, refunded" },
		});
	}
	if (refunds || cancels) await alertFraudWarning({ account, charge, warning, refunds, cancels });
	return { refunded: refunds, ...(cancels && { canceled: subscriptionId }) };
}

// The subscription whose invoice a charge paid, if any.
async function findPaidSubscriptionId(charge) {
	const paymentIntent = stripeId(charge.payment_intent);
	if (!paymentIntent) return null;
	const stripe = getStripe();
	const { data } = await stripe.invoicePayments.list({
		payment: { type: "payment_intent", payment_intent: paymentIntent },
		status: "paid",
		limit: 1,
	});
	const invoiceId = stripeId(data[0]?.invoice);
	if (!invoiceId) return null;
	const invoice = await stripe.invoices.retrieve(invoiceId);
	return stripeId(invoice.parent?.subscription_details?.subscription);
}

async function alertFraudWarning({ account, charge, warning, refunds, cancels }) {
	const amount = formatUsdCents(charge.amount / 100);
	const done = [refunds && "refunded it", cancels && "ended the plan it paid for"].filter(Boolean).join(" and ");
	await Promise.all([
		sendAlert({
			accountId: null,
			key: `fraud-warning:${charge.id}`,
			title: "Payment refunded after a fraud warning",
			detail: `${account ? `Account ${account._id}` : "A payment without an account"}: the card's bank reported a ${amount} payment as fraud (${warning.fraud_type ?? "no type given"}), and MailMonk ${done}.`,
			action: account ? "Look at the account on the admin page, and block it if it's abuse." : "Look at the payment in Stripe.",
			path: "/admin",
			cooldownMinutes: 0,
		}),
		cancels &&
			sendAlert({
				accountId: account._id,
				key: "payment-refunded",
				title: "Your plan ended",
				detail: `Your card's bank reported a ${amount} payment to MailMonk as unauthorized, so we refunded it and ended the plan it paid for. Your newsletters, contacts and campaigns are kept. If you made this payment, chat with us.`,
				path: siteExtensions.supportChatPath ?? "/billing",
				cooldownMinutes: 0,
			}),
	]);
}

export async function handleStripeEvent(event) {
	await connectDb();
	switch (event.type) {
		case "checkout.session.completed":
			return handleCheckoutCompleted(event.data.object);
		case "customer.subscription.created":
		case "customer.subscription.updated":
		case "customer.subscription.deleted":
			return handleSubscriptionChange(event.data.object);
		case "invoice.paid":
			return handleInvoicePaid(event.data.object);
		case "radar.early_fraud_warning.created":
			return handleEarlyFraudWarning(event.data.object);
		default:
			return { ignored: event.type };
	}
}

// Coming back from Checkout: the plan is on before the webhook arrives, so the dashboard opens right away.
export async function syncCheckoutSession({ account, sessionId }) {
	await connectDb();
	const session = await getStripe().checkout.sessions.retrieve(sessionId);
	if (session.client_reference_id !== String(account._id)) return { ignored: "another account's checkout" };
	if (session.status !== "complete") return { ignored: "checkout not complete" };
	return handleCheckoutCompleted(session);
}

const DODO_SUBSCRIPTION_EVENTS = new Set([
	"subscription.active",
	"subscription.renewed",
	"subscription.plan_changed",
	"subscription.on_hold",
	"subscription.paused",
	"subscription.cancelled",
	"subscription.expired",
	"subscription.updated",
	"subscription.unpaused",
	"subscription.past_due",
	"subscription.failed",
]);

function normalizeDodoStatus(rawStatus) {
	switch (String(rawStatus ?? "").toLowerCase()) {
		case "active":
			return "active";
		case "on_hold":
		case "past_due":
			return "past_due";
		case "paused":
			return "paused";
		case "pending":
			return "pending";
		case "cancelled":
		case "canceled":
		case "expired":
		case "failed":
			return "canceled";
		default:
			return String(rawStatus || "canceled").toLowerCase();
	}
}

function resolveDodoPlan(subscription) {
	const mapped = parseDodoProductId(subscription?.product_id);
	if (mapped) return mapped;
	const plan = getPlan(subscription?.metadata?.plan);
	if (!plan) return null;
	const rawInterval = String(subscription?.payment_frequency_interval ?? subscription?.metadata?.interval ?? "").toLowerCase();
	return { plan: plan.id, interval: readInterval(rawInterval) };
}

export async function applyDodoSubscription(account, subscription, { isRenewal = false } = {}) {
	const subId = subscription?.subscription_id;
	if (!subId) return { ignored: "missing subscription_id" };
	const rawStatus = String(subscription.status ?? "").toLowerCase();
	// Pausing a blocked account's billing on Dodo sets status="paused" while MailMonk keeps its plan active until unblocked or 30d expiry.
	const status = rawStatus === "paused" && account.billingPausedAt ? "active" : normalizeDodoStatus(rawStatus);
	const grantsAccess = isPaidStatus(status);
	const isCurrent = !account.dodoSubscriptionId || account.dodoSubscriptionId === subId;
	if (!isCurrent && !grantsAccess) return { ignored: "an older subscription" };

	const price = resolveDodoPlan(subscription);
	if (!price) console.error(`[billing] Dodo subscription ${subId} has unknown product_id: ${subscription.product_id}`);
	const periodStart = toIsoDate(subscription.previous_billing_date) ?? toIsoDate(subscription.created_at);
	const periodEnd = toIsoDate(subscription.next_billing_date);
	const cancelAt = toIsoDate(subscription.cancelled_at) ?? (subscription.cancel_at_next_billing_date ? periodEnd : null);

	const paidThrough = account.usage?.paidThrough ? new Date(account.usage.paidThrough) : null;
	const isBillingPaused = rawStatus === "paused" || Boolean(account.billingPausedAt);
	const startsUsage =
		grantsAccess &&
		!isBillingPaused &&
		periodStart &&
		periodEnd &&
		(!paidThrough || paidThrough < periodStart || (isRenewal && paidThrough < periodEnd));
	const startsFreeUsage = !grantsAccess && isPaidStatus(account.subscriptionStatus) && hasActiveFreePlan(account);
	const customerId = subscription.customer?.customer_id ?? account.dodoCustomerId ?? null;

	await Account.updateOne(
		{ _id: account._id },
		{
			$set: {
				billingProvider: "dodo",
				...(customerId && { dodoCustomerId: customerId }),
				dodoSubscriptionId: subId,
				subscriptionStatus: status,
				currentPeriodStart: periodStart,
				currentPeriodEnd: periodEnd,
				...(cancelAt && { cancelAt }),
				...(price && { plan: price.plan, interval: price.interval }),
				...(startsUsage && { usage: startUsagePeriod({ start: periodStart, end: periodEnd }) }),
				...(startsFreeUsage && { usage: startFreePlanUsage(account.comp.grantedAt) }),
			},
			...(!cancelAt && { $unset: { cancelAt: 1 } }),
		}
	);
	await applyAccessChange(account, { ...account, billingProvider: "dodo", subscriptionStatus: status });
	return { updated: true, status };
}

export async function changeDodoSubscriptionPlan({ account, planId, interval }) {
	const productId = findDodoProductId(planId, interval);
	const dodo = getDodo();
	await dodo.subscriptions.changePlan(account.dodoSubscriptionId, {
		product_id: productId,
		quantity: 1,
		proration_billing_mode: "prorated_immediately",
	});
	const updated = await dodo.subscriptions.retrieve(account.dodoSubscriptionId);
	await applyDodoSubscription(account, updated);
	return { url: "/billing?updated=1", kind: "portal" };
}

export async function handleDodoEvent(event) {
	await connectDb();
	const type = event?.type;
	const data = event?.data;
	if (!type || !data) return { ignored: "malformed event" };

	if (DODO_SUBSCRIPTION_EVENTS.has(type)) {
		const subId = data.subscription_id;
		if (!subId) return { ignored: "missing subscription_id" };
		const subscription = await getDodo().subscriptions.retrieve(subId);
		const account = await findAccountFor({
			accountId: subscription.metadata?.accountId ?? data.metadata?.accountId,
			subscriptionId: subscription.subscription_id,
			customerId: subscription.customer?.customer_id ?? data.customer?.customer_id,
			provider: "dodo",
		});
		if (!account) {
			console.error(`[billing] Dodo subscription ${subscription.subscription_id} has no account`);
			return { ignored: "no account" };
		}
		return applyDodoSubscription(account, subscription, { isRenewal: type === "subscription.renewed" });
	}

	if (type === "payment.succeeded") {
		const subId = data.subscription_ids?.[0] ?? data.subscription_id;
		if (!subId) return { ignored: "not a subscription payment" };
		const subscription = await getDodo().subscriptions.retrieve(subId);
		const account = await findAccountFor({
			accountId: subscription.metadata?.accountId ?? data.metadata?.accountId,
			subscriptionId: subscription.subscription_id,
			customerId: subscription.customer?.customer_id ?? data.customer?.customer_id,
			provider: "dodo",
		});
		if (!account) return { ignored: "no account" };
		const isRenewal = Array.isArray(data.service_periods) && data.service_periods.length > 0;
		return applyDodoSubscription(account, subscription, { isRenewal });
	}

	if (type === "dispute.opened") {
		const account = await findAccountFor({
			accountId: data.metadata?.accountId,
			customerId: data.customer?.customer_id,
			provider: "dodo",
		});
		await sendAlert({
			accountId: null,
			key: `fraud-warning:dodo-${data.dispute_id ?? data.payment_id ?? "unknown"}`,
			title: "Dodo Payments dispute opened",
			detail: `${account ? `Account ${account._id}` : "A payment without an account"} has an open dispute (${data.dispute_id ?? "no id"}).`,
			action: account ? "Look at the account on the admin page and Dodo Payments." : "Look at the dispute in Dodo Payments.",
			path: "/admin",
			cooldownMinutes: 0,
		});
		return { alerted: true };
	}

	return { ignored: type };
}

function ownsDodoSubscription({ account, subscription, metadata }) {
	const accountId = String(account._id);
	const metaAccountId = metadata?.accountId ?? subscription?.metadata?.accountId;
	if (metaAccountId) return String(metaAccountId) === accountId;
	if (account.dodoSubscriptionId && account.dodoSubscriptionId === subscription?.subscription_id) return true;
	return Boolean(account.dodoCustomerId && account.dodoCustomerId === subscription?.customer?.customer_id);
}

export async function syncDodoCheckout({ account, sessionId, subscriptionId, paymentId }) {
	await connectDb();
	const dodo = getDodo();
	let subId = subscriptionId || null;
	let sessionMetadata = null;

	if (!subId && paymentId) {
		const payment = await dodo.payments.retrieve(paymentId);
		subId = payment.subscription_ids?.[0] ?? null;
		sessionMetadata = payment.metadata;
	}
	if (!subId && sessionId) {
		const session = await dodo.checkoutSessions.retrieve(sessionId);
		if (!session?.payment_id) return { ignored: "checkout not complete" };
		const payment = await dodo.payments.retrieve(session.payment_id);
		subId = payment.subscription_ids?.[0] ?? null;
		sessionMetadata = payment.metadata;
	}
	if (!subId) return { ignored: "no subscription yet" };

	const subscription = await dodo.subscriptions.retrieve(subId);
	if (!ownsDodoSubscription({ account, subscription, metadata: sessionMetadata })) {
		return { ignored: "another account's checkout" };
	}
	return applyDodoSubscription(account, subscription);
}
