import mongoose from "mongoose";
import { accountScoped } from "../lib/account-scope.js";
import { SUBMISSION_STATUSES } from "../lib/form-rules.js";

// Individual submissions received via hosted/embedded/headless custom forms (models/Form.js).
const formSubmissionSchema = new mongoose.Schema(
	{
		formId: { type: mongoose.Schema.Types.ObjectId, ref: "Form", required: true },
		newsletterId: { type: mongoose.Schema.Types.ObjectId, ref: "Newsletter", required: true },
		data: { type: mongoose.Schema.Types.Mixed, default: {} },
		submitterEmail: { type: String, trim: true, lowercase: true },
		submitterName: { type: String, trim: true },
		status: { type: String, enum: SUBMISSION_STATUSES, default: "new" },
		sourceDomain: { type: String, trim: true },
		country: { type: String, trim: true },
		alertSentAt: { type: Date },
		alertError: { type: String },
		autoReplySentAt: { type: Date },
		autoReplyError: { type: String },
		lastReply: {
			subject: { type: String },
			sentAt: { type: Date },
			sentBy: { type: String },
		},
		syncedContactId: { type: mongoose.Schema.Types.ObjectId, ref: "Contact" },
	},
	{ timestamps: true }
);

formSubmissionSchema.plugin(accountScoped);
formSubmissionSchema.index({ accountId: 1, formId: 1, createdAt: -1 });
formSubmissionSchema.index({ accountId: 1, formId: 1, status: 1, createdAt: -1 });

export default mongoose.models.FormSubmission || mongoose.model("FormSubmission", formSubmissionSchema);
