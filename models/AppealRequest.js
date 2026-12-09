import mongoose from "mongoose";

// Public human appeal cases (C9): submitted without requiring sign-in when an account is paused/suspended.
const appealRequestSchema = new mongoose.Schema(
	{
		email: { type: String, required: true, lowercase: true, trim: true, maxlength: 320 },
		accountId: { type: String, trim: true, maxlength: 64 },
		summary: { type: String, required: true, trim: true, maxlength: 2000 },
		status: { type: String, enum: ["pending", "resolved", "dismissed"], default: "pending" },
		reviewedBy: { type: String, trim: true, maxlength: 320 },
		reviewedAt: { type: Date },
	},
	{
		timestamps: true,
		collection: "appeal_requests",
	}
);

appealRequestSchema.index({ status: 1, createdAt: -1 });

const AppealRequest = mongoose.models.AppealRequest ?? mongoose.model("AppealRequest", appealRequestSchema);

export default AppealRequest;
