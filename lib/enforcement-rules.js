// Pure rules for MailMonk's fair-play enforcement ladder (C7 / docs/05-POLICIES-ABUSE-COMPLIANCE.md).
// No database imports so it can be unit-tested directly and reused by UI and email builders.

export const ENFORCEMENT_STATES = ["active", "warned", "paused", "suspended", "reinstated"];
export const IMMEDIATE_PAUSE_REASONS = ["phishing", "malware", "illegal", "compromised", "reputation_risk"];

export const WARN_DEADLINE_HOURS = 72;
export const SUSPENDED_EXPORT_DAYS = 30;
export const APPEAL_SLA_LABEL = "1 business day";

// Allowed state transitions. Jumping directly from active -> paused is allowed only with immediate: true
// (phishing, malware, illegal content, compromised account, or imminent sending-reputation danger).
export const ALLOWED_TRANSITIONS = {
	active: ["warned", "paused"],
	warned: ["paused", "suspended", "reinstated", "active"],
	paused: ["suspended", "reinstated", "active"],
	suspended: ["reinstated"],
	reinstated: ["active", "warned", "paused"],
};

export const STATE_LABELS = {
	active: "Active",
	warned: "Warned",
	paused: "Paused",
	suspended: "Suspended",
	reinstated: "Reinstated",
};

export const IMMEDIATE_REASON_LABELS = {
	phishing: "Phishing content",
	malware: "Malware or malicious links",
	illegal: "Illegal content",
	compromised: "Compromised account",
	reputation_risk: "Imminent sending reputation risk",
};

export function normalizeEnforcementState(value) {
	return ENFORCEMENT_STATES.includes(value) ? value : "active";
}

export function canTransitionEnforcement(fromState, toState, { immediate = false, immediateReason = null } = {}) {
	const from = normalizeEnforcementState(fromState);
	const to = normalizeEnforcementState(toState);
	if (from === to) return { ok: false, error: `Account is already ${STATE_LABELS[from].toLowerCase()}` };
	if (!ENFORCEMENT_STATES.includes(toState)) return { ok: false, error: "Invalid enforcement state" };
	if (!ALLOWED_TRANSITIONS[from]?.includes(to)) {
		return { ok: false, error: `Cannot move directly from ${STATE_LABELS[from]} to ${STATE_LABELS[to]}` };
	}
	if (from === "active" && to === "paused") {
		if (!immediate) {
			return { ok: false, error: "Warn the customer first (72h deadline) before pausing, or mark an immediate abuse exception." };
		}
		if (!IMMEDIATE_PAUSE_REASONS.includes(immediateReason)) {
			return { ok: false, error: `Select an immediate pause reason: ${IMMEDIATE_PAUSE_REASONS.join(", ")}` };
		}
	}
	return { ok: true };
}

export function isExportWindowOpen(enforcement, now = Date.now()) {
	const state = normalizeEnforcementState(enforcement?.state);
	if (state !== "suspended") return true;
	if (!enforcement?.exportUntil) return true;
	const until = new Date(enforcement.exportUntil).getTime();
	return Number.isFinite(until) ? until >= now : true;
}

function escapeHtml(value) {
	return String(value ?? "")
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#39;");
}

function formatUtc(date) {
	if (!date) return null;
	const d = new Date(date);
	if (!Number.isFinite(d.getTime())) return null;
	return d.toISOString().replace("T", " ").slice(0, 16) + " UTC";
}

// Plain-language, non-threatening enforcement email matching docs/05 §7:
// exact problem, evidence, what to do, deadline, export link, and human appeal link.
export function buildEnforcementEmail({
	appName = "MailMonk",
	state,
	reason,
	evidence,
	fixSteps,
	deadlineAt,
	exportUrl,
	exportUntil,
	appealUrl,
	immediateReason,
}) {
	const safeState = normalizeEnforcementState(state);
	const deadlineText = formatUtc(deadlineAt);
	const exportUntilText = formatUtc(exportUntil);

	const headlines = {
		warned: `Action needed on your ${appName} account`,
		paused: `Sending is paused on your ${appName} account`,
		suspended: `Your ${appName} account has been suspended`,
		reinstated: `Your ${appName} account has been reinstated`,
		active: `Your ${appName} account is active`,
	};
	const intros = {
		warned: "We noticed an issue that could affect your email deliverability. Your account can still send for now, and nothing is locked.",
		paused: immediateReason
			? `Sending is paused right away to protect your domain and shared infrastructure (${IMMEDIATE_REASON_LABELS[immediateReason] ?? immediateReason}). Your login and data export remain open.`
			: "Sending is paused because the earlier warning was not resolved before the deadline. Your login and data export remain open.",
		suspended: "Your account is closed for sending after review. Your contacts are never held hostage — you can still download your data and request a human review.",
		reinstated: "Thank you for resolving the issue. Sending is enabled again on your account.",
		active: "Your account is in good standing and sending is enabled.",
	};

	const subject = headlines[safeState];
	const lines = [intros[safeState]];
	if (reason) lines.push("", `Issue: ${reason}`);
	if (evidence) lines.push(`Evidence: ${evidence}`);
	if (fixSteps) lines.push(`What to do: ${fixSteps}`);
	if (safeState === "warned" && deadlineText) lines.push(`Deadline to respond or fix: ${deadlineText}`);
	if (exportUrl) {
		lines.push(
			"",
			`Download your contacts (CSV${exportUntilText ? `, link valid until ${exportUntilText}` : ""}): ${exportUrl}`
		);
	}
	if (appealUrl && (safeState === "warned" || safeState === "paused" || safeState === "suspended")) {
		lines.push(`Appeal or reply to a human (SLA: ${APPEAL_SLA_LABEL}): ${appealUrl}`);
	}

	const htmlParts = [
		`<div style="max-width:560px;margin:0 auto;padding:28px 24px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#0f172a;line-height:1.55">`,
		`<h1 style="margin:0 0 12px;font-size:20px;line-height:1.25">${escapeHtml(subject)}</h1>`,
		`<p style="margin:0 0 16px;font-size:14px;color:#334155">${escapeHtml(intros[safeState])}</p>`,
	];
	if (reason || evidence || fixSteps || (safeState === "warned" && deadlineText)) {
		htmlParts.push(`<div style="margin:0 0 18px;padding:14px 16px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;font-size:13px">`);
		if (reason) htmlParts.push(`<p style="margin:0 0 8px"><strong>Issue:</strong> ${escapeHtml(reason)}</p>`);
		if (evidence) htmlParts.push(`<p style="margin:0 0 8px"><strong>Evidence:</strong> ${escapeHtml(evidence)}</p>`);
		if (fixSteps) htmlParts.push(`<p style="margin:0 0 8px"><strong>What to do:</strong> ${escapeHtml(fixSteps)}</p>`);
		if (safeState === "warned" && deadlineText) {
			htmlParts.push(`<p style="margin:0"><strong>Deadline:</strong> ${escapeHtml(deadlineText)}</p>`);
		}
		htmlParts.push(`</div>`);
	}
	if (exportUrl) {
		htmlParts.push(
			`<p style="margin:0 0 10px;font-size:13px"><strong>Your data stays yours:</strong> <a href="${escapeHtml(exportUrl)}" style="color:#0f766e">Download contacts CSV</a>${exportUntilText ? ` (available until ${escapeHtml(exportUntilText)})` : ""}.</p>`
		);
	}
	if (appealUrl && (safeState === "warned" || safeState === "paused" || safeState === "suspended")) {
		htmlParts.push(
			`<p style="margin:0 0 16px;font-size:13px">Think this is a mistake or already fixed it? <a href="${escapeHtml(appealUrl)}" style="color:#0f766e">Request a human review</a> (no login required — reply target: ${escapeHtml(APPEAL_SLA_LABEL)}).</p>`
		);
	}
	htmlParts.push(`<p style="margin:18px 0 0;font-size:12px;color:#64748b">— The ${escapeHtml(appName)} team</p></div>`);

	return { subject, text: lines.join("\n"), html: htmlParts.join("") };
}
