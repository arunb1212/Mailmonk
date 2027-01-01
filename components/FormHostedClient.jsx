"use client";

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import Mascot from "@/components/Mascot";

// Interactive client renderer for hosted /f/<accessKey> forms and embeddable iframes.
export default function FormHostedClient({ form, endpointUrl }) {
	const [values, setValues] = useState(() =>
		Object.fromEntries(
			(form.fields ?? []).map((field) => [
				field.key,
				field.type === "checkbox" ? false : field.type === "select" && field.required ? (field.options?.[0] ?? "") : "",
			])
		)
	);
	const [honeypot, setHoneypot] = useState("");
	const [status, setStatus] = useState({ state: "idle", message: "" });

	function updateField(key, value) {
		setValues((current) => ({ ...current, [key]: value }));
	}

	async function handleSubmit(event) {
		event.preventDefault();
		setStatus({ state: "submitting", message: "" });
		try {
			const response = await fetch(endpointUrl, {
				method: "POST",
				headers: { "Content-Type": "application/json", Accept: "application/json" },
				body: JSON.stringify({ ...values, website: honeypot }),
			});
			const data = await response.json().catch(() => null);
			if (!response.ok || !data?.ok) {
				setStatus({ state: "error", message: data?.error || "Could not submit form. Please try again." });
				return;
			}
			if (form.redirectUrl) {
				window.top.location.href = form.redirectUrl;
				return;
			}
			setStatus({ state: "done", message: data.message || form.successMessage || "Thanks! Your submission was received." });
		} catch {
			setStatus({ state: "error", message: "Network error. Please try again." });
		}
	}

	if (status.state === "done") {
		return (
			<div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
				<Mascot
					variant="celebrate"
					size="md"
					fallback={<CheckCircle2 className="size-10 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />}
				/>
				<h2 className="text-lg font-semibold">{form.name}</h2>
				<p className="max-w-sm text-sm text-pretty text-muted-foreground">{status.message}</p>
				<button
					type="button"
					onClick={() => setStatus({ state: "idle", message: "" })}
					className="mt-2 text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
				>
					Submit another response
				</button>
			</div>
		);
	}

	return (
		<form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
			<div>
				<h1 className="text-xl font-semibold tracking-tight">{form.name}</h1>
			</div>
			<input
				type="text"
				name="website"
				value={honeypot}
				onChange={(e) => setHoneypot(e.target.value)}
				tabIndex={-1}
				autoComplete="off"
				aria-hidden="true"
				className="hidden"
			/>
			{(form.fields ?? []).map((field) => (
				<div key={field.key} className="flex flex-col gap-1.5">
					{field.type === "checkbox" ? (
						<label className="flex items-start gap-2.5 text-sm">
							<input
								type="checkbox"
								checked={Boolean(values[field.key])}
								onChange={(e) => updateField(field.key, e.target.checked)}
								required={field.required}
								className="mt-0.5 size-4 rounded border-border accent-primary"
							/>
							<span>
								{field.label}
								{field.required && <span className="ml-0.5 text-destructive">*</span>}
							</span>
						</label>
					) : (
						<>
							<label htmlFor={`field-${field.key}`} className="text-sm font-medium">
								{field.label}
								{field.required && <span className="ml-0.5 text-destructive">*</span>}
							</label>
							{field.type === "textarea" ? (
								<textarea
									id={`field-${field.key}`}
									value={values[field.key] ?? ""}
									onChange={(e) => updateField(field.key, e.target.value)}
									placeholder={field.placeholder}
									required={field.required}
									rows={4}
									className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
								/>
							) : field.type === "select" ? (
								<select
									id={`field-${field.key}`}
									value={values[field.key] ?? ""}
									onChange={(e) => updateField(field.key, e.target.value)}
									required={field.required}
									className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
								>
									{(field.options ?? []).length > 0 && !field.required && <option value="">Choose an option...</option>}
									{(field.options ?? []).map((option) => (
										<option key={option} value={option}>
											{option}
										</option>
									))}
								</select>
							) : (
								<input
									id={`field-${field.key}`}
									type={field.type === "email" ? "email" : field.type === "tel" ? "tel" : "text"}
									value={values[field.key] ?? ""}
									onChange={(e) => updateField(field.key, e.target.value)}
									placeholder={field.placeholder}
									required={field.required}
									className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
								/>
							)}
						</>
					)}
				</div>
			))}

			{status.state === "error" && (
				<p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
					{status.message}
				</p>
			)}

			<button
				type="submit"
				disabled={status.state === "submitting"}
				className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
			>
				{status.state === "submitting" && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
				{form.buttonText || "Send message"}
			</button>
		</form>
	);
}
