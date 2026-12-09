"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const TOOLS = [
	"",
	"Mailchimp",
	"Substack",
	"ConvertKit / Kit",
	"Beehiiv",
	"MailerLite",
	"Brevo / Sendinblue",
	"Google Sheets / None",
	"Other",
];

// Public beta waitlist signup form backed by POST /api/waitlist (honeypot + consent + rate limited).
export default function FormWaitlist({ idPrefix = "hero", variant = "full", className }) {
	const [email, setEmail] = useState("");
	const [currentTool, setCurrentTool] = useState("");
	const [consent, setConsent] = useState(true);
	const [website, setWebsite] = useState("");
	const [status, setStatus] = useState({ type: "idle", message: "" });
	const [isSubmitting, setIsSubmitting] = useState(false);

	async function handleSubmit(event) {
		event.preventDefault();
		if (isSubmitting) return;
		setIsSubmitting(true);
		setStatus({ type: "idle", message: "" });

		try {
			const response = await fetch("/api/waitlist", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({
					email: email.trim(),
					currentTool: currentTool || undefined,
					consent,
					website,
				}),
			});
			const data = await response.json().catch(() => ({}));
			if (!response.ok) {
				setStatus({ type: "error", message: data.error || "Could not join the waitlist right now." });
				return;
			}
			setStatus({
				type: "success",
				message: data.message || "You're on the MailMonk beta waitlist. Watch your inbox for an invite.",
			});
			setEmail("");
			setCurrentTool("");
		} catch {
			setStatus({ type: "error", message: "Network error. Please try again in a moment." });
		} finally {
			setIsSubmitting(false);
		}
	}

	if (status.type === "success") {
		return (
			<div
				role="status"
				className={cn(
					"flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 text-sm text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-100",
					className
				)}
			>
				<CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
				<div className="flex flex-col gap-1">
					<p className="font-semibold">Request received</p>
					<p className="text-xs leading-relaxed opacity-90">{status.message}</p>
				</div>
			</div>
		);
	}

	const isCompact = variant === "compact";

	return (
		<form onSubmit={handleSubmit} className={cn("flex flex-col gap-3", className)} noValidate>
			{/* Honeypot field invisible to human visitors */}
			<div aria-hidden="true" className="pointer-events-none fixed -left-[9999px] h-0 w-0 overflow-hidden">
				<label htmlFor={`${idPrefix}-website`}>Website</label>
				<input
					id={`${idPrefix}-website`}
					name="website"
					type="text"
					tabIndex={-1}
					autoComplete="off"
					value={website}
					onChange={(event) => setWebsite(event.target.value)}
				/>
			</div>

			<div className={cn("flex flex-col gap-2.5", isCompact && "sm:flex-row sm:items-center")}>
				<div className={cn("grid gap-2.5", isCompact ? "flex-1" : "sm:grid-cols-2")}>
					<Input
						id={`${idPrefix}-waitlist-email`}
						name="email"
						type="email"
						required
						maxLength={320}
						value={email}
						onChange={(event) => setEmail(event.target.value)}
						placeholder="Enter your email address"
						aria-label="Email address"
						className="h-11 rounded-full bg-background px-4 text-sm"
					/>
					{!isCompact && (
						<select
							id={`${idPrefix}-waitlist-tool`}
							name="currentTool"
							value={currentTool}
							onChange={(event) => setCurrentTool(event.target.value)}
							aria-label="Current email tool (optional)"
							className="h-11 w-full rounded-full border border-input bg-background px-4 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
						>
							<option value="">Current tool (optional)</option>
							{TOOLS.filter(Boolean).map((tool) => (
								<option key={tool} value={tool}>
									Using {tool}
								</option>
							))}
						</select>
					)}
				</div>

				<Button
					type="submit"
					disabled={isSubmitting}
					className={cn(
						"h-11 shrink-0 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground shadow-xs hover:bg-primary/90",
						!isCompact && "w-full sm:w-fit"
					)}
				>
					{isSubmitting ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<>
							Request beta access
							<ArrowRight className="size-4" />
						</>
					)}
				</Button>
			</div>

			<label htmlFor={`${idPrefix}-waitlist-consent`} className="flex cursor-pointer items-start gap-2 text-xs text-muted-foreground select-none">
				<input
					id={`${idPrefix}-waitlist-consent`}
					name="consent"
					type="checkbox"
					checked={consent}
					onChange={(event) => setConsent(event.target.checked)}
					className="mt-0.5 size-3.5 rounded border-border accent-brand"
				/>
				<span>Send me a confirmation and my invite email when my workspace is approved (no spam).</span>
			</label>

			{status.type === "error" && (
				<p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
					{status.message}
				</p>
			)}
		</form>
	);
}
