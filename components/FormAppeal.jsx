"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

// Public human appeal form (C9) allowing paused or suspended owners to request review without signing in.
export default function FormAppeal({ initialEmail = "", initialAccountId = "" }) {
	const [email, setEmail] = useState(initialEmail);
	const [accountId, setAccountId] = useState(initialAccountId);
	const [summary, setSummary] = useState("");
	const [website, setWebsite] = useState("");
	const [status, setStatus] = useState({ type: "idle", message: "", appealId: null });
	const [isSubmitting, setIsSubmitting] = useState(false);

	async function handleSubmit(event) {
		event.preventDefault();
		if (isSubmitting) return;
		setIsSubmitting(true);
		setStatus({ type: "idle", message: "", appealId: null });

		try {
			const res = await fetch("/api/appeal", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({
					email: email.trim(),
					accountId: accountId.trim() || undefined,
					summary: summary.trim(),
					website,
				}),
			});
			const data = await res.json().catch(() => ({}));
			if (!res.ok) {
				setStatus({ type: "error", message: data.error || "Could not submit your appeal right now.", appealId: null });
				return;
			}
			setStatus({
				type: "success",
				message: data.message || "Appeal submitted. A human reviewer will respond within 1 business day.",
				appealId: data.appealId ?? null,
			});
			setSummary("");
		} catch {
			setStatus({ type: "error", message: "Network error. Please try again in a moment.", appealId: null });
		} finally {
			setIsSubmitting(false);
		}
	}

	if (status.type === "success") {
		return (
			<div
				role="status"
				className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-5 text-sm text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-100"
			>
				<CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
				<div className="flex flex-col gap-1">
					<p className="font-semibold">Appeal submitted for human review</p>
					<p className="text-xs leading-relaxed opacity-90">{status.message}</p>
					{status.appealId && <p className="font-mono text-[11px] opacity-80">Case ID: {status.appealId}</p>}
				</div>
			</div>
		);
	}

	return (
		<form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
			<div aria-hidden="true" className="pointer-events-none fixed -left-[9999px] h-0 w-0 overflow-hidden">
				<label htmlFor="appeal-website">Website</label>
				<input id="appeal-website" name="website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
			</div>

			<div className="grid gap-4 sm:grid-cols-2">
				<div className="flex flex-col gap-1.5">
					<Label htmlFor="appeal-email">Workspace owner email</Label>
					<Input
						id="appeal-email"
						type="email"
						required
						maxLength={320}
						value={email}
						onChange={(event) => setEmail(event.target.value)}
						placeholder="you@company.com"
						className="h-10 rounded-xl bg-background"
					/>
				</div>
				<div className="flex flex-col gap-1.5">
					<Label htmlFor="appeal-account-id">Workspace / Account ID (optional)</Label>
					<Input
						id="appeal-account-id"
						type="text"
						maxLength={64}
						value={accountId}
						onChange={(event) => setAccountId(event.target.value)}
						placeholder="From your alert email"
						className="h-10 rounded-xl bg-background font-mono text-xs"
					/>
				</div>
			</div>

			<div className="flex flex-col gap-1.5">
				<Label htmlFor="appeal-summary">What happened &amp; what changed?</Label>
				<Textarea
					id="appeal-summary"
					required
					rows={5}
					maxLength={2000}
					value={summary}
					onChange={(event) => setSummary(event.target.value)}
					placeholder="Describe how your subscribers opted in, which list segment was cleaned, or why this pause was a false positive..."
					className="rounded-2xl bg-background"
				/>
			</div>

			{status.type === "error" && (
				<p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
					{status.message}
				</p>
			)}

			<Button type="submit" disabled={isSubmitting} className="h-11 w-full rounded-full sm:w-fit sm:px-6">
				{isSubmitting ? (
					<Loader2 className="size-4 animate-spin" />
				) : (
					<>
						Submit appeal for human review
						<ArrowRight className="size-4" />
					</>
				)}
			</Button>
		</form>
	);
}
