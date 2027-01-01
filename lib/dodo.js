import "server-only";
import DodoPayments from "dodopayments";
import { getAppUrl, getDodoEnvironment } from "@/lib/config";
import { INTERVALS, PLANS } from "@/lib/plans";

const INTERVAL_ALIASES = {
	month: ["month", "monthly"],
	year: ["year", "yearly"],
};

let cachedClient = null;

export function isDodoConfigured(env = process.env) {
	return Boolean(String(env.DODO_PAYMENTS_API_KEY ?? "").trim());
}

export function getDodo() {
	if (!isDodoConfigured()) throw new Error("Dodo Payments is not configured (DODO_PAYMENTS_API_KEY)");
	const bearerToken = String(process.env.DODO_PAYMENTS_API_KEY).trim();
	const webhookKey = process.env.DODO_PAYMENTS_WEBHOOK_KEY ? String(process.env.DODO_PAYMENTS_WEBHOOK_KEY).trim() : null;
	const environment = getDodoEnvironment(process.env);
	const baseURL = process.env.DODO_PAYMENTS_BASE_URL ? String(process.env.DODO_PAYMENTS_BASE_URL).trim() : null;
	const signature = JSON.stringify([bearerToken, webhookKey, environment, baseURL]);
	if (!cachedClient || cachedClient.signature !== signature) {
		cachedClient = {
			signature,
			client: new DodoPayments({
				bearerToken,
				...(webhookKey && { webhookKey }),
				environment,
				...(baseURL && { baseURL }),
				maxRetries: process.env.NODE_ENV === "test" ? 0 : 2,
				fetch: (...args) => globalThis.fetch(...args),
			}),
		};
	}
	return cachedClient.client;
}

function parseProductsJson(raw) {
	const text = String(raw ?? "").trim();
	if (!text) return {};
	try {
		const parsed = JSON.parse(text);
		return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
	} catch (error) {
		console.error("[billing] Invalid DODO_PRODUCTS JSON:", error.message);
		return {};
	}
}

function getDodoProductMap(env = process.env) {
	const json = parseProductsJson(env.DODO_PRODUCTS);
	const byKey = new Map();
	const byProductId = new Map();

	for (const { id: plan } of PLANS) {
		const nested = json[plan] && typeof json[plan] === "object" ? json[plan] : null;
		for (const interval of INTERVALS) {
			let productId = null;
			for (const alias of INTERVAL_ALIASES[interval]) {
				const jsonValue = nested?.[alias] ?? json[`${plan}_${alias}`] ?? json[`${plan}:${alias}`] ?? json[`${plan}.${alias}`];
				if (typeof jsonValue === "string" && jsonValue.trim()) productId = jsonValue.trim();
			}
			for (const alias of INTERVAL_ALIASES[interval]) {
				const envValue = String(env[`DODO_PRODUCT_${plan.toUpperCase()}_${alias.toUpperCase()}`] ?? "").trim();
				if (envValue) productId = envValue;
			}
			if (productId) {
				byKey.set(`${plan}:${interval}`, productId);
				byProductId.set(productId, { plan, interval });
			}
		}
	}
	return { byKey, byProductId };
}

export function hasDodoProductId(planId, interval, env = process.env) {
	return getDodoProductMap(env).byKey.has(`${planId}:${interval}`);
}

export function findDodoProductId(planId, interval, env = process.env) {
	const productId = getDodoProductMap(env).byKey.get(`${planId}:${interval}`);
	if (!productId) throw new Error(`Missing Dodo Payments product ID for ${planId} (${interval})`);
	return productId;
}

export function parseDodoProductId(productId, env = process.env) {
	if (!productId) return null;
	return getDodoProductMap(env).byProductId.get(String(productId).trim()) ?? null;
}

export async function findDodoPlansOnSale(env = process.env) {
	const { byKey } = getDodoProductMap(env);
	if (byKey.size === 0) return PLANS;
	return PLANS.filter(({ id }) => INTERVALS.some((interval) => byKey.has(`${id}:${interval}`)));
}

export async function createDodoCheckoutSession({ account, user, planId, interval, attribution = {} }) {
	const productId = findDodoProductId(planId, interval);
	const accountId = String(account._id);
	const appUrl = getAppUrl();
	const customer = account.dodoCustomerId
		? { customer_id: account.dodoCustomerId }
		: { email: user.email, ...(user.name && { name: user.name }) };
	const session = await getDodo().checkoutSessions.create({
		product_cart: [{ product_id: productId, quantity: 1 }],
		customer,
		metadata: { ...attribution, accountId, plan: planId, interval },
		return_url: `${appUrl}/billing/return`,
		cancel_url: `${appUrl}/billing?interval=${interval}`,
		customization: {
			theme_config: {
				radius: "12px",
				pay_button_text: `Subscribe to MailMonk ${planId.charAt(0).toUpperCase()}${planId.slice(1)}`,
				light: {
					button_primary: "#ff5a2c",
					button_primary_hover: "#ec4316",
					button_text_primary: "#ffffff",
					input_focus_border: "#ff5a2c",
				},
				dark: {
					button_primary: "#ff6438",
					button_primary_hover: "#f0481c",
					button_text_primary: "#ffffff",
					input_focus_border: "#ff6438",
				},
			},
		},
	});
	if (!session?.checkout_url) throw new Error("Dodo Payments didn't return a checkout URL");
	return session.checkout_url;
}

export async function createDodoPortalSession({ account }) {
	if (!account.dodoCustomerId) throw new Error("Account has no Dodo Payments customer ID");
	const session = await getDodo().customers.customerPortal.create(account.dodoCustomerId, {
		return_url: `${getAppUrl()}/billing`,
	});
	if (!session?.link) throw new Error("Dodo Payments didn't return a portal link");
	return session.link;
}

export function unwrapDodoWebhook(rawBody, headers) {
	const secret = String(process.env.DODO_PAYMENTS_WEBHOOK_KEY ?? "").trim();
	if (!secret) throw new Error("Dodo Payments webhook secret is not configured");
	return getDodo().webhooks.unwrap(rawBody, {
		headers: {
			"webhook-id": headers.get("webhook-id") ?? "",
			"webhook-signature": headers.get("webhook-signature") ?? "",
			"webhook-timestamp": headers.get("webhook-timestamp") ?? "",
		},
		key: secret,
	});
}
