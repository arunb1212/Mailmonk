import { getHost, isAllowedHost, normalizeDomain, normalizeDomains } from "./signup-form.js";

export { getHost, isAllowedHost, normalizeDomain, normalizeDomains };

export const FORM_FIELD_TYPES = ["text", "email", "tel", "textarea", "select", "checkbox"];
export const SUBMISSION_STATUSES = ["new", "read", "spam"];

export const FORM_LIMITS = {
	name: 80,
	maxFormsPerNewsletter: 25,
	maxFields: 25,
	maxFieldKey: 40,
	maxFieldLabel: 80,
	maxPlaceholder: 120,
	maxOptions: 30,
	maxOptionLength: 80,
	buttonText: 40,
	successMessage: 300,
	redirectUrl: 300,
	alertSubject: 160,
	alertRecipients: 5,
	autoReplySubject: 160,
	autoReplyBody: 4000,
	maxPayloadKeys: 40,
	maxPayloadBytes: 16_000,
	maxValueLength: 4000,
};

export const FORM_RATE_LIMITS = {
	perIp: { name: "custom-form-ip", limit: 20, window: "10 m" },
	perForm: { name: "custom-form-id", limit: 200, window: "10 m" },
};

export const FORM_TEMPLATES = [
	{
		id: "contact",
		name: "Contact us",
		description: "Name, email, and message ready for alerts & replies",
		buttonText: "Send message",
		successMessage: "Thanks for reaching out! We'll get back to you shortly.",
		fields: [
			{ key: "name", label: "Name", type: "text", placeholder: "Jane Doe", required: true },
			{ key: "email", label: "Email", type: "email", placeholder: "jane@example.com", required: true },
			{ key: "message", label: "Message", type: "textarea", placeholder: "How can we help?", required: true },
		],
	},
	{
		id: "lead",
		name: "Lead capture",
		description: "Collect inquiries, sync consented leads to Contacts, and auto-reply",
		buttonText: "Request info",
		successMessage: "Thanks! Check your inbox for more details.",
		contactSync: { enabled: true, tags: ["lead"], requireConsent: true },
		autoReply: {
			enabled: true,
			subject: "Thanks for your request",
			body: "Hi there,\n\nThanks for getting in touch! Our team received your details and will reply shortly.",
		},
		fields: [
			{ key: "name", label: "Full name", type: "text", placeholder: "Jane Doe", required: true },
			{ key: "email", label: "Work email", type: "email", placeholder: "jane@company.com", required: true },
			{ key: "company", label: "Company", type: "text", placeholder: "Acme Inc.", required: false },
			{ key: "interest", label: "Topic", type: "select", placeholder: "", required: false, options: ["Sales inquiry", "Partnership", "Product demo"] },
			{ key: "consent", label: "Send me occasional updates and resources", type: "checkbox", placeholder: "", required: false },
		],
	},
	{
		id: "feedback",
		name: "Feedback form",
		description: "Gather product or reader feedback directly into your inbox",
		buttonText: "Submit feedback",
		successMessage: "Thank you for sharing your feedback!",
		fields: [
			{ key: "email", label: "Email (optional)", type: "email", placeholder: "you@example.com", required: false },
			{ key: "rating", label: "How was your experience?", type: "select", placeholder: "", required: true, options: ["Great", "Okay", "Needs work"] },
			{ key: "feedback", label: "Feedback", type: "textarea", placeholder: "Tell us what you think...", required: true },
		],
	},
	{
		id: "blank",
		name: "Headless endpoint",
		description: "Bring your own HTML/React form and POST any fields via access key",
		buttonText: "Submit",
		successMessage: "Submission received.",
		fields: [
			{ key: "email", label: "Email", type: "email", placeholder: "you@example.com", required: true },
			{ key: "message", label: "Message", type: "textarea", placeholder: "Your message", required: true },
		],
	},
];

const KEY_PATTERN = /^[a-z][a-z0-9_]{0,39}$/;
const RESERVED_SUBMISSION_KEYS = new Set(["website", "botcheck", "access_key", "redirect"]);

export function getFormTemplate(templateId) {
	return FORM_TEMPLATES.find(({ id }) => id === templateId) ?? FORM_TEMPLATES[0];
}

export function getFormPaths(accessKey) {
	const key = String(accessKey ?? "");
	return {
		endpoint: `/api/forms/${key}`,
		hosted: `/f/${key}`,
		done: `/f/${key}/done`,
	};
}

export function cleanFieldKey(value, fallbackIndex = 0) {
	const cleaned = String(value ?? "")
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9_]+/g, "_")
		.replace(/^_+|_+$/g, "")
		.slice(0, FORM_LIMITS.maxFieldKey);
	if (!cleaned) return `field_${fallbackIndex + 1}`;
	return /^[a-z]/.test(cleaned) ? cleaned : `f_${cleaned}`.slice(0, FORM_LIMITS.maxFieldKey);
}

export function normalizeFormFields(rawFields) {
	const list = Array.isArray(rawFields) ? rawFields.slice(0, FORM_LIMITS.maxFields) : [];
	const usedKeys = new Set();
	const result = [];
	for (let index = 0; index < list.length; index++) {
		const raw = list[index];
		if (!raw || typeof raw !== "object") continue;
		const label = String(raw.label ?? "").trim().slice(0, FORM_LIMITS.maxFieldLabel);
		let key = cleanFieldKey(raw.key || label, index);
		if (RESERVED_SUBMISSION_KEYS.has(key)) key = `custom_${key}`.slice(0, FORM_LIMITS.maxFieldKey);
		while (usedKeys.has(key)) {
			key = `${key.slice(0, FORM_LIMITS.maxFieldKey - 2)}_${usedKeys.size}`.slice(0, FORM_LIMITS.maxFieldKey);
		}
		usedKeys.add(key);
		const type = FORM_FIELD_TYPES.includes(raw.type) ? raw.type : "text";
		const options =
			type === "select"
				? [...new Set((Array.isArray(raw.options) ? raw.options : String(raw.options ?? "").split(",")).map((o) => String(o).trim().slice(0, FORM_LIMITS.maxOptionLength)).filter(Boolean))].slice(0, FORM_LIMITS.maxOptions)
				: undefined;
		result.push({
			key,
			label: label || key,
			type,
			placeholder: String(raw.placeholder ?? "").trim().slice(0, FORM_LIMITS.maxPlaceholder),
			required: Boolean(raw.required),
			...(options && { options }),
		});
	}
	return result;
}

export function validateFormConfig(values) {
	const name = String(values?.name ?? "").trim();
	if (!name) return "Enter a form name";
	if (name.length > FORM_LIMITS.name) return `Keep the form name under ${FORM_LIMITS.name} characters`;
	if (Array.isArray(values?.fields) && values.fields.length > FORM_LIMITS.maxFields) {
		return `Keep forms to ${FORM_LIMITS.maxFields} fields at most`;
	}
	for (const field of values?.fields ?? []) {
		if (!KEY_PATTERN.test(field.key)) return `Invalid field key "${field.key}"`;
		if (field.type === "select" && (!field.options || field.options.length === 0)) {
			return `Add at least one option for "${field.label}"`;
		}
	}
	const redirectUrl = String(values?.redirectUrl ?? "").trim();
	if (redirectUrl) {
		if (redirectUrl.length > FORM_LIMITS.redirectUrl || !URL.canParse(redirectUrl)) return "Enter a valid redirect URL";
		const { protocol } = new URL(redirectUrl);
		if (protocol !== "http:" && protocol !== "https:") return "Redirect URL must start with http:// or https://";
	}
	const domains = normalizeDomains(values?.allowedDomains);
	if (domains.length > 10) return "List 10 allowed sites at most";
	return null;
}

function coerceScalar(value, type) {
	if (type === "checkbox") {
		if (typeof value === "boolean") return value;
		const text = String(value ?? "").trim().toLowerCase();
		return text === "true" || text === "on" || text === "1" || text === "yes";
	}
	return String(value ?? "").trim().slice(0, FORM_LIMITS.maxValueLength);
}

const BASIC_EMAIL_PATTERN = /^[^\s@<>",]+@[^\s@<>",]+\.[^\s@<>",]+$/;

// Validates & normalizes incoming public submission payloads (supports both configured Form.fields and extra
// arbitrary Web3Forms-style HTML inputs while staying within payload byte/key budgets).
export function validateSubmissionPayload(form, rawBody) {
	if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
		return { error: "Invalid form payload" };
	}
	const entries = Object.entries(rawBody).filter(([key]) => !RESERVED_SUBMISSION_KEYS.has(key));
	if (entries.length === 0) return { error: "Submit at least one field" };
	if (entries.length > FORM_LIMITS.maxPayloadKeys) {
		return { error: `Too many fields (max ${FORM_LIMITS.maxPayloadKeys})` };
	}

	const fields = form?.fields ?? [];
	const byKey = new Map(fields.map((f) => [f.key, f]));
	const data = {};

	// Check schema fields first so required rules & select options are enforced cleanly.
	for (const field of fields) {
		const hasValue = Object.hasOwn(rawBody, field.key);
		const rawVal = hasValue ? rawBody[field.key] : field.type === "checkbox" ? false : "";
		const value = coerceScalar(rawVal, field.type);

		if (field.required) {
			if (field.type === "checkbox" && value !== true) return { error: `${field.label} is required` };
			if (field.type !== "checkbox" && !value) return { error: `${field.label} is required` };
		}
		if (field.type === "email" && value && !BASIC_EMAIL_PATTERN.test(value)) {
			return { error: `Enter a valid ${field.label.toLowerCase()}` };
		}
		if (field.type === "select" && value && field.options?.length && !field.options.includes(value)) {
			return { error: `Invalid choice for ${field.label}` };
		}
		if (field.type === "checkbox") data[field.key] = value;
		else if (value) data[field.key] = value;
	}

	// Preserve arbitrary extra HTML/JSON keys (Web3Forms headless style) safely capped.
	for (const [rawKey, rawVal] of entries) {
		const key = cleanFieldKey(rawKey, 0);
		if (byKey.has(key) || RESERVED_SUBMISSION_KEYS.has(key)) continue;
		if (rawVal === undefined || rawVal === null) continue;
		const text = Array.isArray(rawVal)
			? rawVal.map((item) => String(item).trim()).filter(Boolean).join(", ")
			: typeof rawVal === "object"
				? ""
				: String(rawVal).trim();
		if (text) data[key] = text.slice(0, FORM_LIMITS.maxValueLength);
	}

	if (Object.keys(data).length === 0) return { error: "Submit at least one value" };
	const totalBytes = new TextEncoder().encode(JSON.stringify(data)).length;
	if (totalBytes > FORM_LIMITS.maxPayloadBytes) {
		return { error: "Submission is too large" };
	}

	// Detect email & name for inbox display, replies, alerts, and optional Contact sync.
	const emailField = fields.find((f) => f.type === "email");
	const rawEmail = (emailField ? data[emailField.key] : data.email) ?? "";
	const submitterEmail = BASIC_EMAIL_PATTERN.test(String(rawEmail).trim().toLowerCase()) ? String(rawEmail).trim().toLowerCase() : null;
	const submitterName = String(data.name || data.full_name || data.first_name || "").trim().slice(0, 120) || null;

	return { data, submitterEmail, submitterName };
}

function htmlTagForField(field) {
	const name = field.key;
	const req = field.required ? " required" : "";
	const ph = field.placeholder ? ` placeholder="${field.placeholder.replaceAll('"', "&quot;")}"` : "";
	if (field.type === "textarea") {
		return `  <label>${field.label}\n    <textarea name="${name}"${ph}${req}></textarea>\n  </label>`;
	}
	if (field.type === "select") {
		const opts = (field.options ?? []).map((o) => `      <option value="${o.replaceAll('"', "&quot;")}">${o}</option>`).join("\n");
		return `  <label>${field.label}\n    <select name="${name}"${req}>\n${opts}\n    </select>\n  </label>`;
	}
	if (field.type === "checkbox") {
		return `  <label>\n    <input type="checkbox" name="${name}" value="true"${req} />\n    ${field.label}\n  </label>`;
	}
	const inputType = field.type === "email" ? "email" : field.type === "tel" ? "tel" : "text";
	return `  <label>${field.label}\n    <input type="${inputType}" name="${name}"${ph}${req} />\n  </label>`;
}

export function getFormEmbedSnippets({ appUrl, form }) {
	const base = String(appUrl ?? "").replace(/\/$/, "");
	const paths = getFormPaths(form?.accessKey);
	const endpointUrl = `${base}${paths.endpoint}`;
	const hostedUrl = `${base}${paths.hosted}`;
	const fieldsHtml = (form?.fields ?? []).map(htmlTagForField).join("\n\n");

	const htmlSnippet = [
		`<form action="${endpointUrl}" method="POST">`,
		`  <!-- Honeypot spam protection -->`,
		`  <input type="text" name="website" style="display:none" tabindex="-1" autocomplete="off" />`,
		fieldsHtml ? `\n${fieldsHtml}\n` : "",
		`  <button type="submit">${form?.buttonText || "Send message"}</button>`,
		`</form>`,
	]
		.filter(Boolean)
		.join("\n");

	const sampleBody = Object.fromEntries(
		(form?.fields ?? []).map((f) => [f.key, f.type === "checkbox" ? true : f.placeholder || (f.type === "email" ? "jane@example.com" : "Sample")])
	);

	const jsSnippet = [
		`const response = await fetch("${endpointUrl}", {`,
		`  method: "POST",`,
		`  headers: {`,
		`    "Content-Type": "application/json",`,
		`    Accept: "application/json",`,
		`  },`,
		`  body: JSON.stringify(${JSON.stringify(sampleBody, null, 4).replaceAll("\n", "\n  ")}),`,
		`});`,
		`const result = await response.json();`,
	].join("\n");

	const iframeSnippet = `<iframe\n  src="${hostedUrl}"\n  title="${(form?.name || "Form").replaceAll('"', "&quot;")}"\n  style="width:100%;max-width:560px;min-height:460px;border:0;border-radius:12px"\n></iframe>`;

	return { endpointUrl, hostedUrl, htmlSnippet, jsSnippet, iframeSnippet };
}
