import "server-only";
import { isCloud, isEmailAllowed } from "@/lib/config";
import { connectDb } from "@/lib/db";
import { isObjectIdString, normalizeEmail } from "@/lib/validation";
import AllowlistEntry from "@/models/AllowlistEntry";
import AppealRequest from "@/models/AppealRequest";
import WaitlistEntry from "@/models/WaitlistEntry";

const DOMAIN_PATTERN = /^@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

// Normalizes either an individual email address or an "@domain.tld" wildcard rule.
export function normalizeAllowlistInput(value) {
	const text = String(value ?? "").trim().toLowerCase();
	if (!text) return null;
	if (text.startsWith("@")) return DOMAIN_PATTERN.test(text) ? text : null;
	return normalizeEmail(text);
}

// Checks env allowlist/admins synchronously first, then checks admin-managed AllowlistEntry documents in MongoDB.
export async function isEmailAllowedWithDb(email, env = process.env) {
	if (isCloud(env)) return true;
	if (isEmailAllowed(email, env)) return true;
	const address = String(email ?? "").trim().toLowerCase();
	const at = address.lastIndexOf("@");
	if (at < 1 || at === address.length - 1) return false;
	const domain = address.slice(at);
	await connectDb();
	const match = await AllowlistEntry.findOne({ email: { $in: [address, domain] } }).select({ _id: 1 }).lean();
	return Boolean(match);
}

export async function listAllowlistEntries(limit = 200) {
	await connectDb();
	return AllowlistEntry.find({}).sort({ createdAt: -1, _id: -1 }).limit(limit).lean();
}

export async function addAllowlistEntry({ email, note, addedBy }) {
	const normalized = normalizeAllowlistInput(email);
	if (!normalized) throw new Error("Enter a valid email address or @domain");
	const cleanNote = String(note ?? "").trim().slice(0, 200) || undefined;
	await connectDb();
	const existing = await AllowlistEntry.findOne({ email: normalized }).lean();
	if (existing) {
		const updated = await AllowlistEntry.findByIdAndUpdate(
			existing._id,
			{ $set: { ...(cleanNote !== undefined && { note: cleanNote }), addedBy: String(addedBy ?? "").trim() || existing.addedBy } },
			{ returnDocument: "after", lean: true }
		);
		return { entry: updated, created: false, before: { email: existing.email, note: existing.note ?? null } };
	}
	const created = await AllowlistEntry.create({
		email: normalized,
		...(cleanNote !== undefined && { note: cleanNote }),
		...(addedBy && { addedBy: String(addedBy).trim() }),
	});
	return { entry: created.toObject(), created: true, before: null };
}

export async function removeAllowlistEntry(idOrEmail) {
	await connectDb();
	const key = String(idOrEmail ?? "").trim();
	if (!key) return null;
	const query = isObjectIdString(key) ? { _id: key } : { email: normalizeAllowlistInput(key) ?? key.toLowerCase() };
	return AllowlistEntry.findOneAndDelete(query).lean();
}

export async function listWaitlistEntries(limit = 100) {
	await connectDb();
	return WaitlistEntry.find({}).sort({ status: 1, createdAt: -1 }).limit(limit).lean();
}

export async function markWaitlistInvited(email) {
	const normalized = normalizeEmail(email);
	if (!normalized) return null;
	await connectDb();
	return WaitlistEntry.findOneAndUpdate({ email: normalized }, { $set: { status: "invited" } }, { returnDocument: "after", lean: true });
}

export async function listAppealRequests(limit = 50) {
	await connectDb();
	return AppealRequest.find({}).sort({ status: 1, createdAt: -1 }).limit(limit).lean();
}
