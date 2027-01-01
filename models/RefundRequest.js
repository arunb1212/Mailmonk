import mongoose from "mongoose";
import { DEFAULT_CURRENCY, SUPPORTED_CURRENCIES } from "../lib/credit-rules.js";
import { REFUND_STATUSES } from "../lib/refund-rules.js";

// Pro-rated unused prepaid credit refund requests (C10).
// Approved requests write a REFUND entry to CreditLedger idempotently and record an AdminAuditLog row.
const refundRequestSchema = new mongoose.Schema(
	{
		accountId: { type: mongoose.Schema.Types.ObjectId, ref: "Account", required: true, index: true },
		requestedBy: { type: String, trim: true, maxlength: 320 },
		credits: {
			type: Number,
			required: true,
			validate: { validator: (v) => Number.isInteger(v) && v > 0, message: "credits must be a positive integer" },
		},
		amountMinor: { type: Number, required: true, min: 0 },
		currency: { type: String, enum: SUPPORTED_CURRENCIES, default: DEFAULT_CURRENCY },
		reason: { type: String, trim: true, maxlength: 500 },
		status: { type: String, enum: REFUND_STATUSES, default: "pending" },
		reviewedBy: { type: String, trim: true, maxlength: 320 },
		reviewedAt: { type: Date },
	},
	{
		timestamps: { createdAt: true, updatedAt: false },
		collection: "refund_requests",
	}
);

refundRequestSchema.index({ status: 1, createdAt: -1 });

const RefundRequest = mongoose.models.RefundRequest ?? mongoose.model("RefundRequest", refundRequestSchema);

export default RefundRequest;
