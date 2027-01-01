import { MAX_CONDITION_DEPTH, formatDuration, getStepId, getWaitMs, listChildren } from "./automation-rules.js";
import { cleanTag } from "./contact-fields.js";

// Evaluates which path an imaginary contact travels through an automation flow given simulated engagement and profile.
export function simulateAutomationPath({
	steps = [],
	assumedOpened = true,
	assumedClicked = true,
	subscriberTags = [],
	subscriberSegmentIds = [],
} = {}) {
	const real = steps.filter(({ type }) => type !== "slot");
	const tags = new Set(subscriberTags.map(cleanTag).filter(Boolean));
	const segments = new Set(subscriberSegmentIds.map(String).filter(Boolean));
	const activeNodeIds = new Set(["trigger"]);
	const activeEdgeIds = new Set();
	const branchChoices = new Map();
	let emailCount = 0;
	let actionCount = 0;
	let totalWaitMs = 0;

	function evaluateCondition(step) {
		const check = step.check ?? {};
		if (check.type === "opened") return Boolean(assumedOpened);
		if (check.type === "clicked") return Boolean(assumedClicked);
		if (check.type === "tagged") {
			const tag = cleanTag(check.tag ?? "");
			return Boolean(tag && tags.has(tag));
		}
		if (check.type === "segment") {
			const id = String(check.segment ?? check.segmentId ?? "");
			return Boolean(id && segments.has(id));
		}
		return true;
	}

	function walk(parentId, branch, previousId, depth) {
		if (depth > MAX_CONDITION_DEPTH) return;
		const list = listChildren(real, parentId, branch);
		let prev = previousId;
		for (const step of list) {
			const id = getStepId(step);
			activeNodeIds.add(id);
			activeEdgeIds.add(`${prev}-${id}`);
			prev = id;
			if (step.type === "email") {
				emailCount += 1;
			} else if (step.type === "wait") {
				totalWaitMs += getWaitMs(step);
			} else if (step.type === "action") {
				actionCount += 1;
				const tag = cleanTag(step.action?.tag ?? "");
				if (step.action?.type === "add_tag" && tag) tags.add(tag);
				if (step.action?.type === "remove_tag" && tag) tags.delete(tag);
			} else if (step.type === "condition") {
				const chosen = evaluateCondition(step) ? "yes" : "no";
				branchChoices.set(id, chosen);
				walk(id, chosen, id, depth + 1);
				return;
			}
		}
		const endId = `end:${parentId ?? "root"}:${branch ?? ""}`;
		activeNodeIds.add(endId);
		activeEdgeIds.add(`${prev}-${endId}`);
	}

	walk(null, null, "trigger", 0);

	return {
		activeNodeIds,
		activeEdgeIds,
		branchChoices,
		emailCount,
		actionCount,
		totalWaitMs,
		waitLabel: totalWaitMs > 0 ? formatDuration(totalWaitMs) : "Immediate",
		hasOpenedCondition: real.some((step) => step.type === "condition" && step.check?.type === "opened"),
		hasClickedCondition: real.some((step) => step.type === "condition" && step.check?.type === "clicked"),
		conditionTags: [...new Set(real.filter((step) => step.type === "condition" && step.check?.type === "tagged").map((s) => cleanTag(s.check?.tag ?? "")).filter(Boolean))],
		conditionSegments: [...new Set(real.filter((step) => step.type === "condition" && step.check?.type === "segment").map((s) => String(s.check?.segment ?? s.check?.segmentId ?? "")).filter(Boolean))],
	};
}
