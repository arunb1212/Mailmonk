import mongoose from "mongoose";
import { DEFAULT_CURRENCY, LEDGER_TYPES, SUPPORTED_CURRENCIES } from "../lib/credit-rules.js";

// Append-only prepaid credit & usage passbook (C4).
// Never mutate or delete rows; balance is always derived from the sum of entries.
// Positive credits: TOPUP, RELEASE (and positive ADJUSTMENT).
// Negative credits: HOLD, USAGE, REFUND, EXPIRY (and negative ADJUSTMENT).
const creditLedgerSchema = new mongoose.Schema(
	{
		accountId: { type: mongoose.Schema.Types.ObjectId, ref: "Account", required: true, index: true },
		type: { type: String, enum: LEDGER_TYPES, required: true },
		// Signed integer count of email credits (1 credit = 1 accepted email).
		credits: {
			type: Number,
			required: true,
			validate: { validator: (v) => Number.isInteger(v) && v !== 0, message: "credits must be a non-zero integer" },
		},
		// Signed integer minor units (paise for INR, cents for USD).
		amountMinor: {
			type: Number,
			required: true,
			validate: { validator: (v) => Number.isInteger(v), message: "amountMinor must be an integer" },
		},
		currency: { type: String, enum: SUPPORTED_CURRENCIES, default: DEFAULT_CURRENCY },
		referenceType: {
			type: String,
			enum: ["campaign", "payment", "admin", "refund", "system"],
			default: "admin",
		},
		referenceId: { type: String, trim: true, maxlength: 160 },
		// Ensures duplicate webhooks or retries never double-credit or double-charge.
		idempotencyKey: { type: String, trim: true, maxlength: 200 },
		reason: { type: String, trim: true, maxlength: 500 },
		actor: { type: String, trim: true, maxlength: 320 },
	},
	{
		timestamps: { createdAt: true, updatedAt: false },
		collection: "credit_ledger",
	}
);

creditLedgerSchema.index({ accountId: 1, createdAt: -1 });
creditLedgerSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });
creditLedgerSchema.index({ referenceType: 1, referenceId: 1 });

const CreditLedger = mongoose.models.CreditLedger ?? mongoose.model("CreditLedger", creditLedgerSchema);

export default CreditLedger;
