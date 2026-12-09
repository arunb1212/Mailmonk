import mongoose from "mongoose";
import { accountScoped } from "../lib/account-scope.js";
import { FORM_FIELD_TYPES } from "../lib/form-rules.js";

const formFieldSchema = new mongoose.Schema(
	{
		_id: false,
		key: { type: String, required: true, trim: true, lowercase: true },
		label: { type: String, required: true, trim: true },
		type: { type: String, enum: FORM_FIELD_TYPES, default: "text" },
		placeholder: { type: String, trim: true, default: "" },
		required: { type: Boolean, default: false },
		options: { type: [String], default: undefined },
	},
	{ _id: false }
);

const counter = { type: Number, default: 0 };

// Custom forms (C17 - Web3Forms-style): users design custom fields, embed via script/iframe or plain HTML POST to
// /api/forms/<accessKey>, inspect every submission in MailMonk, and configure owner alerts & submitter auto-replies.
const formSchema = new mongoose.Schema(
	{
		newsletterId: { type: mongoose.Schema.Types.ObjectId, ref: "Newsletter", required: true },
		name: { type: String, required: true, trim: true, default: "Contact form" },
		// Public token used in embed & headless POST URLs (/api/forms/<accessKey>, /f/<accessKey>).
		accessKey: { type: String, required: true, unique: true, immutable: true },
		enabled: { type: Boolean, default: true },
		fields: { type: [formFieldSchema], default: [] },
		buttonText: { type: String, trim: true, default: "Send message" },
		successMessage: { type: String, trim: true, default: "Thanks! Your message has been received." },
		redirectUrl: { type: String, trim: true, default: "" },
		allowedDomains: { type: [String], default: undefined },
		alert: {
			enabled: { type: Boolean, default: true },
			subject: { type: String, trim: true, default: "" },
			// Additional verified workspace/team/verified-domain emails to notify on each submission.
			recipients: { type: [String], default: undefined },
		},
		autoReply: {
			enabled: { type: Boolean, default: false },
			subject: { type: String, trim: true, default: "We received your message" },
			body: { type: String, trim: true, default: "Thanks for reaching out! We received your submission and will reply soon." },
		},
		contactSync: {
			enabled: { type: Boolean, default: false },
			tags: { type: [String], default: undefined },
			// When true, only syncs submitters if a consent checkbox field is checked (or field key "consent" is truthy).
			requireConsent: { type: Boolean, default: true },
		},
		stats: { total: counter, unread: counter, spam: counter },
		lastSubmittedAt: { type: Date },
		deletedAt: { type: Date },
	},
	{ timestamps: true }
);

formSchema.plugin(accountScoped);
formSchema.index({ accountId: 1, newsletterId: 1, createdAt: -1 });

export default mongoose.models.Form || mongoose.model("Form", formSchema);
