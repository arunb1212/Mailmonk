// Pure rules for new-workspace daily send caps & warm-up ramp (C15 / docs/08 §4).
// Keeps brand-new public signups from damaging shared sending reputation while rewarding healthy senders.

export const ABUSE_REVIEW_STATUSES = ["approved", "pending_review", "flagged"];
export const PENDING_REVIEW_DAILY_CAP = 50;

export const NEW_WORKSPACE_RAMP = [
	{ maxDay: 3, dailyLimit: 200, label: "Days 1–3" },
	{ maxDay: 7, dailyLimit: 500, label: "Days 4–7" },
	{ maxDay: 14, dailyLimit: 2_000, label: "Week 2" },
	{ maxDay: 21, dailyLimit: 5_000, label: "Week 3" },
	{ maxDay: 28, dailyLimit: 15_000, label: "Week 4" },
];

const DAY_MS = 24 * 60 * 60 * 1000;

export function getDailySendCapForAccount({ createdAt, abuseStatus = "approved", now = Date.now() } = {}) {
	if (abuseStatus === "flagged") {
		return { dayNumber: 0, stageLabel: "Flagged — paused pending review", dailyLimit: 0, requiresReview: true };
	}
	if (abuseStatus === "pending_review") {
		return { dayNumber: 0, stageLabel: "Pending review", dailyLimit: PENDING_REVIEW_DAILY_CAP, requiresReview: true };
	}
	const createdMs = createdAt ? new Date(createdAt).getTime() : Number.NaN;
	if (!Number.isFinite(createdMs)) {
		return { dayNumber: 1, stageLabel: NEW_WORKSPACE_RAMP[0].label, dailyLimit: NEW_WORKSPACE_RAMP[0].dailyLimit, requiresReview: false };
	}
	const nowMs = now instanceof Date ? now.getTime() : Number(now);
	const dayNumber = Math.max(1, Math.floor((nowMs - createdMs) / DAY_MS) + 1);
	const stage = NEW_WORKSPACE_RAMP.find((item) => dayNumber <= item.maxDay);
	if (!stage) {
		return { dayNumber, stageLabel: "Graduated", dailyLimit: null, requiresReview: false };
	}
	return { dayNumber, stageLabel: stage.label, dailyLimit: stage.dailyLimit, requiresReview: false };
}

export function canSendUnderDailyCap({ sentToday = 0, wanted = 1, createdAt, abuseStatus = "approved", now = Date.now() }) {
	const cap = getDailySendCapForAccount({ createdAt, abuseStatus, now });
	if (cap.dailyLimit === null) return { ok: true, cap, remaining: null };
	const remaining = Math.max(0, cap.dailyLimit - Math.max(0, Math.trunc(Number(sentToday) || 0)));
	const requested = Math.max(0, Math.trunc(Number(wanted) || 0));
	if (requested > remaining) {
		return {
			ok: false,
			cap,
			remaining,
			error:
				cap.dailyLimit === 0
					? "This workspace is paused pending abuse review."
					: `Daily warm-up cap reached (${cap.stageLabel}: ${cap.dailyLimit.toLocaleString()}/day, ${remaining.toLocaleString()} left today).`,
		};
	}
	return { ok: true, cap, remaining };
}
