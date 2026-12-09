import mongoose from "mongoose";

// Admin-managed beta allowlist entries persisted in MongoDB (in addition to ALLOWED_EMAILS / ADMIN_EMAILS).
// An entry may be a full normalized email ("user@example.com") or a domain rule ("@example.com").
const allowlistEntrySchema = new mongoose.Schema(
	{
		email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 320 },
		note: { type: String, trim: true, maxlength: 200 },
		addedBy: { type: String, trim: true, maxlength: 320 },
	},
	{ timestamps: true }
);

const AllowlistEntry = mongoose.models.AllowlistEntry ?? mongoose.model("AllowlistEntry", allowlistEntrySchema);

export default AllowlistEntry;
