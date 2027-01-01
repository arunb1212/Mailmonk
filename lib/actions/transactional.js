import "server-only";
import * as z from "zod";
import { defineAction } from "@/lib/actions/define-action";
import { actionError } from "@/lib/actions/errors";
import { findNewsletter, newsletterInput, toIso } from "@/lib/actions/shared";
import { sendTransactionalEmail } from "@/lib/sending";
import { MAX_EMAIL_LENGTH, normalizeEmail } from "@/lib/validation";

const GROUP = "Transactional";

export const sendTransactionalEmailAction = defineAction({
	name: "send_transactional_email",
	title: "Send a transactional email",
	description:
		"Sends one transactional email (receipt, password reset, notification, or order update) from a newsletter's verified sender domain, respecting local and global suppression lists and monthly plan limits. Confirm before sending: sending can't be undone.",
	group: GROUP,
	http: { method: "POST", path: "/transactional", status: 201 },
	permission: "full",
	destructive: true,
	idempotent: false,
	openWorld: true,
	requiresPlan: true,
	rateLimit: { limit: 120, window: "1 m" },
	example: {
		to: "reader@example.com",
		subject: "Your receipt from MailMonk",
		text: "Thanks for your order! Your receipt ID is #1042.",
	},
	input: z.object({
		newsletter: newsletterInput,
		to: z.string().trim().min(3).max(MAX_EMAIL_LENGTH).describe("Recipient email address"),
		subject: z.string().trim().min(1).max(200).describe("Email subject line (single line, no line breaks)"),
		html: z.string().max(200_000).optional().describe("HTML email body. Provide html, text, or both."),
		text: z.string().max(100_000).optional().describe("Plain-text email body. Provide text, html, or both."),
		replyTo: z.string().trim().max(MAX_EMAIL_LENGTH).optional().describe("Optional Reply-To email address"),
	}),
	output: z.object({
		messageId: z.string().describe("MailMonk message ID"),
		providerMessageId: z.string().nullable().describe("Provider message ID, when returned"),
		to: z.string().describe("Normalized recipient email address"),
		subject: z.string().describe("Sent email subject"),
		sentAt: z.string().describe("ISO timestamp when accepted for sending"),
	}),
	handler: async ({ account, input }) => {
		const recipient = normalizeEmail(input.to);
		if (!recipient) throw actionError("validation_failed", "Recipient email is invalid");
		if (/[\r\n]/.test(input.subject)) throw actionError("validation_failed", "Subject cannot contain line breaks");
		if (!input.html?.trim() && !input.text?.trim()) {
			throw actionError("validation_failed", "Provide html or text content");
		}
		if (input.replyTo && !normalizeEmail(input.replyTo)) {
			throw actionError("validation_failed", "replyTo email is invalid");
		}
		const newsletter = await findNewsletter(account, input.newsletter, { _id: 1, name: 1, fromName: 1, fromEmail: 1, replyTo: 1 });
		const result = await sendTransactionalEmail({
			accountId: account._id,
			newsletterId: newsletter._id,
			to: recipient,
			subject: input.subject,
			html: input.html ?? "",
			text: input.text ?? "",
			replyTo: input.replyTo ?? null,
		});
		return {
			messageId: result.messageId,
			providerMessageId: result.providerMessageId ?? null,
			to: recipient,
			subject: input.subject,
			sentAt: toIso(result.sentAt),
		};
	},
});

export const transactionalActions = [sendTransactionalEmailAction];
