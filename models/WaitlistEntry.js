import mongoose from "mongoose";

// Waitlist signups from the public landing page (B4).
const waitlistEntrySchema = new mongoose.Schema(
	{
		email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 320 },
		currentTool: { type: String, trim: true, maxlength: 80 },
		consent: { type: Boolean, required: true },
		source: { type: String, trim: true, maxlength: 60, default: "landing" },
		status: { type: String, enum: ["pending", "invited"], default: "pending" },
	},
	{
		timestamps: { createdAt: true, updatedAt: true },
		collection: "waitlist_entries",
	}
);

waitlistEntrySchema.index({ createdAt: -1 });

const WaitlistEntry = mongoose.models.WaitlistEntry ?? mongoose.model("WaitlistEntry", waitlistEntrySchema);

export default WaitlistEntry;
