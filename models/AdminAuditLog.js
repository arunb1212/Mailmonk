import mongoose from "mongoose";

// Immutable record of every admin state change for accountability in /admin and /api/admin/audit.
const adminAuditLogSchema = new mongoose.Schema(
	{
		actor: { type: String, required: true, trim: true, maxlength: 320 },
		action: { type: String, required: true, trim: true, maxlength: 80 },
		targetType: { type: String, required: true, trim: true, maxlength: 40 },
		targetId: { type: String, required: true, trim: true, maxlength: 160 },
		before: { type: mongoose.Schema.Types.Mixed, default: null },
		after: { type: mongoose.Schema.Types.Mixed, default: null },
		reason: { type: String, trim: true, maxlength: 500 },
	},
	{
		timestamps: { createdAt: true, updatedAt: false },
		collection: "admin_audit_log",
	}
);

adminAuditLogSchema.index({ createdAt: -1 });
adminAuditLogSchema.index({ targetId: 1, createdAt: -1 });

const AdminAuditLog = mongoose.models.AdminAuditLog ?? mongoose.model("AdminAuditLog", adminAuditLogSchema);

export default AdminAuditLog;
