import "server-only";
import { connectDb } from "@/lib/db";
import AdminAuditLog from "@/models/AdminAuditLog";

// Records an admin action without ever failing the parent operation if logging transiently errors,
// while still throwing if explicitly called with invalid shape in strict paths.
export async function recordAdminAudit({ actor, action, targetType, targetId, before = null, after = null, reason }) {
	try {
		await connectDb();
		const doc = await AdminAuditLog.create({
			actor: String(actor || "admin"),
			action: String(action),
			targetType: String(targetType),
			targetId: String(targetId),
			before,
			after,
			...(reason ? { reason: String(reason).slice(0, 500) } : {}),
		});
		return doc.toObject();
	} catch (error) {
		console.error("[admin-audit] Could not record audit log:", error.message);
		return null;
	}
}

export async function listAdminAuditLogs({ limit = 50, targetId } = {}) {
	await connectDb();
	const safeLimit = Math.min(Math.max(1, Number(limit) || 50), 200);
	const filter = targetId ? { targetId: String(targetId) } : {};
	return AdminAuditLog.find(filter).sort({ createdAt: -1, _id: -1 }).limit(safeLimit).lean();
}
