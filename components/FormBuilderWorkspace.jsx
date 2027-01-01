"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
	ArrowDown,
	ArrowUp,
	Bell,
	ChevronLeft,
	Code2,
	Download,
	ExternalLink,
	Inbox,
	Loader2,
	Mail,
	Palette,
	Plus,
	Reply,
	Search,
	Send,
	ShieldAlert,
	Trash2,
} from "lucide-react";
import {
	deleteForm,
	deleteFormSubmission,
	loadFormSubmissions,
	replyFormSubmission,
	saveForm,
	setFormSubmissionStatus,
} from "@/app/(app)/forms/actions";
import BadgeStatus from "@/components/BadgeStatus";
import BlockCode from "@/components/BlockCode";
import ButtonCopy from "@/components/ButtonCopy";
import Mascot from "@/components/Mascot";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cleanFieldKey, FORM_FIELD_TYPES, FORM_LIMITS, getFormEmbedSnippets } from "@/lib/form-rules";
import { formatNumber, formatRelative } from "@/lib/format";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const FIELD_TYPE_LABELS = {
	text: "Text",
	email: "Email",
	tel: "Phone",
	textarea: "Long text",
	select: "Dropdown",
	checkbox: "Checkbox",
};

function toDraft(form) {
	return {
		name: form.name ?? "Contact form",
		enabled: Boolean(form.enabled),
		fields: (form.fields ?? []).map((f) => ({
			key: f.key,
			label: f.label,
			type: f.type,
			placeholder: f.placeholder ?? "",
			required: Boolean(f.required),
			optionsText: (f.options ?? []).join(", "),
		})),
		buttonText: form.buttonText ?? "Send message",
		successMessage: form.successMessage ?? "Thanks! Your message has been received.",
		redirectUrl: form.redirectUrl ?? "",
		allowedDomainsText: (form.allowedDomains ?? []).join("\n"),
		alert: {
			enabled: Boolean(form.alert?.enabled),
			subject: form.alert?.subject ?? "",
			recipientsText: (form.alert?.recipients ?? []).join(", "),
		},
		autoReply: {
			enabled: Boolean(form.autoReply?.enabled),
			subject: form.autoReply?.subject ?? "We received your message",
			body: form.autoReply?.body ?? "Thanks for reaching out! We received your message and will reply soon.",
		},
		contactSync: {
			enabled: Boolean(form.contactSync?.enabled),
			tagsText: (form.contactSync?.tags ?? []).join(", "),
			requireConsent: form.contactSync?.requireConsent ?? true,
		},
	};
}

function toSavePayload(draft) {
	return {
		name: draft.name,
		enabled: draft.enabled,
		fields: draft.fields.map((f, index) => ({
			key: cleanFieldKey(f.key || f.label, index),
			label: f.label.trim() || f.key,
			type: f.type,
			placeholder: f.placeholder ?? "",
			required: Boolean(f.required),
			...(f.type === "select" && {
				options: String(f.optionsText ?? "")
					.split(",")
					.map((item) => item.trim())
					.filter(Boolean),
			}),
		})),
		buttonText: draft.buttonText,
		successMessage: draft.successMessage,
		redirectUrl: draft.redirectUrl,
		allowedDomains: draft.allowedDomainsText
			.split(/\n|,/)
			.map((s) => s.trim())
			.filter(Boolean),
		alert: {
			enabled: draft.alert.enabled,
			subject: draft.alert.subject,
			recipients: draft.alert.recipientsText
				.split(/,|\n/)
				.map((s) => s.trim())
				.filter(Boolean),
		},
		autoReply: {
			enabled: draft.autoReply.enabled,
			subject: draft.autoReply.subject,
			body: draft.autoReply.body,
		},
		contactSync: {
			enabled: draft.contactSync.enabled,
			tags: draft.contactSync.tagsText
				.split(",")
				.map((s) => s.trim().toLowerCase())
				.filter(Boolean),
			requireConsent: draft.contactSync.requireConsent,
		},
	};
}

export default function FormBuilderWorkspace({
	form: initialForm,
	initialSubmissions,
	initialNextCursor,
	appUrl,
	ownerEmail,
	isSendingEnabled,
}) {
	const [form, setForm] = useState(initialForm);
	const [draft, setDraft] = useState(() => toDraft(initialForm));
	const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(toDraft(initialForm)));
	const [submissions, setSubmissions] = useState(initialSubmissions);
	const [nextCursor, setNextCursor] = useState(initialNextCursor);
	const [selectedId, setSelectedId] = useState(initialSubmissions[0]?.id ?? null);
	const [activeTab, setActiveTab] = useState(initialSubmissions.length > 0 ? "submissions" : "design");
	const [statusFilter, setStatusFilter] = useState("all");
	const [searchQuery, setSearchQuery] = useState("");
	const [replyOpen, setReplyOpen] = useState(false);
	const [replySubject, setReplySubject] = useState("");
	const [replyBody, setReplyBody] = useState("");
	const [deleteOpen, setDeleteOpen] = useState(false);

	const [isSaving, startSaving] = useTransition();
	const [isDeleting, startDeleting] = useTransition();
	const [isFiltering, startFiltering] = useTransition();
	const [isMutatingSub, startMutatingSub] = useTransition();
	const [isReplying, startReplying] = useTransition();
	const [isTesting, setIsTesting] = useState(false);
	const [justTested, setJustTested] = useState(false);

	const isDirty = JSON.stringify(draft) !== savedSnapshot;
	const snippets = useMemo(() => {
		const payload = toSavePayload(draft);
		return getFormEmbedSnippets({ appUrl, form: { ...form, ...payload } });
	}, [appUrl, form, draft]);

	const selectedSubmission = useMemo(
		() => submissions.find((item) => item.id === selectedId) ?? submissions[0] ?? null,
		[submissions, selectedId]
	);

	function handleSave(event) {
		event?.preventDefault();
		startSaving(async () => {
			const result = await saveForm(form.id, toSavePayload(draft));
			if (result?.error) return void toast.error(result.error);
			setForm(result.form);
			const next = toDraft(result.form);
			setDraft(next);
			setSavedSnapshot(JSON.stringify(next));
			toast.success("Form saved");
		});
	}

	function handleDeleteForm() {
		startDeleting(async () => {
			const result = await deleteForm(form.id);
			if (result?.error) toast.error(result.error);
		});
	}

	function refreshList(nextStatus = statusFilter, nextSearch = searchQuery) {
		startFiltering(async () => {
			const result = await loadFormSubmissions(form.id, { status: nextStatus, search: nextSearch });
			if (result?.error) return void toast.error(result.error);
			setSubmissions(result.submissions);
			setNextCursor(result.nextCursor);
			setSelectedId(result.submissions[0]?.id ?? null);
		});
	}

	function loadMore() {
		if (!nextCursor) return;
		startFiltering(async () => {
			const result = await loadFormSubmissions(form.id, {
				status: statusFilter,
				search: searchQuery,
				cursor: nextCursor,
			});
			if (result?.error) return void toast.error(result.error);
			setSubmissions((current) => [...current, ...result.submissions]);
			setNextCursor(result.nextCursor);
		});
	}

	function changeSubmissionStatus(submissionId, nextStatus) {
		startMutatingSub(async () => {
			const result = await setFormSubmissionStatus(form.id, submissionId, nextStatus);
			if (result?.error) return void toast.error(result.error);
			setSubmissions((current) =>
				current.map((item) => (item.id === submissionId ? result.submission : item))
			);
			toast.success(`Marked as ${nextStatus}`);
		});
	}

	function removeSubmission(submissionId) {
		startMutatingSub(async () => {
			const result = await deleteFormSubmission(form.id, submissionId);
			if (result?.error) return void toast.error(result.error);
			setSubmissions((current) => {
				const filtered = current.filter((item) => item.id !== submissionId);
				if (selectedId === submissionId) setSelectedId(filtered[0]?.id ?? null);
				return filtered;
			});
			toast.success("Submission deleted");
		});
	}

	function openReplyDialog(submission) {
		setReplySubject(`Re: ${form.name}`);
		setReplyBody(`Hi ${submission.submitterName || "there"},\n\nThanks for contacting us!\n\n`);
		setReplyOpen(true);
	}

	function submitReply(event) {
		event.preventDefault();
		if (!selectedSubmission) return;
		startReplying(async () => {
			const result = await replyFormSubmission(form.id, selectedSubmission.id, {
				subject: replySubject,
				body: replyBody,
			});
			if (result?.error) return void toast.error(result.error);
			setSubmissions((current) =>
				current.map((item) => (item.id === selectedSubmission.id ? result.submission : item))
			);
			setReplyOpen(false);
			toast.success(`Email sent to ${selectedSubmission.submitterEmail}`);
		});
	}

	async function sendTestSubmission() {
		if (!draft.enabled) return void toast.error("Turn Accepting on and save before testing");
		setIsTesting(true);
		try {
			const sample = Object.fromEntries(
				draft.fields.map((field, index) => {
					const key = cleanFieldKey(field.key || field.label, index);
					if (field.type === "checkbox") return [key, true];
					if (field.type === "email") return [key, ownerEmail || "test@example.com"];
					if (field.type === "select") {
						const choice = String(field.optionsText ?? "")
							.split(",")
							.map((s) => s.trim())
							.filter(Boolean)[0];
						return [key, choice || "Option 1"];
					}
					if (field.type === "tel") return [key, "+1 555 0100"];
					return [key, field.placeholder || `Sample ${field.label || key}`];
				})
			);
			if (Object.keys(sample).length === 0) sample.message = "Test submission from MailMonk";
			const response = await fetch(`/api/forms/${form.accessKey}`, {
				method: "POST",
				headers: { "Content-Type": "application/json", Accept: "application/json" },
				body: JSON.stringify(sample),
			});
			const data = await response.json().catch(() => null);
			if (!response.ok || !data?.ok) {
				toast.error(data?.error || "Test submission failed");
				return;
			}
			toast.success("Test submission saved");
			setJustTested(true);
			setStatusFilter("all");
			refreshList("all", "");
			setActiveTab("submissions");
		} catch {
			toast.error("Could not reach form endpoint");
		} finally {
			setIsTesting(false);
		}
	}

	function addField(type) {
		if (draft.fields.length >= FORM_LIMITS.maxFields) {
			return void toast.error(`Maximum ${FORM_LIMITS.maxFields} fields per form`);
		}
		const n = draft.fields.length + 1;
		const defaults = {
			text: { key: `field_${n}`, label: `Text field ${n}`, placeholder: "" },
			email: { key: "email", label: "Email", placeholder: "jane@example.com" },
			tel: { key: "phone", label: "Phone", placeholder: "+1 555 0100" },
			textarea: { key: "message", label: "Message", placeholder: "Write your message..." },
			select: { key: `choice_${n}`, label: "Choose an option", placeholder: "", optionsText: "Option 1, Option 2" },
			checkbox: { key: "consent", label: "I agree to receive email updates", placeholder: "" },
		}[type];

		setDraft((current) => ({
			...current,
			fields: [
				...current.fields,
				{
					key: cleanFieldKey(defaults.key, n - 1),
					label: defaults.label,
					type,
					placeholder: defaults.placeholder ?? "",
					required: false,
					optionsText: defaults.optionsText ?? "",
				},
			],
		}));
	}

	function updateFieldAt(index, patch) {
		setDraft((current) => ({
			...current,
			fields: current.fields.map((field, idx) => (idx === index ? { ...field, ...patch } : field)),
		}));
	}

	function moveField(index, dir) {
		const target = index + dir;
		if (target < 0 || target >= draft.fields.length) return;
		setDraft((current) => {
			const next = [...current.fields];
			const [moved] = next.splice(index, 1);
			next.splice(target, 0, moved);
			return { ...current, fields: next };
		});
	}

	function removeFieldAt(index) {
		setDraft((current) => ({
			...current,
			fields: current.fields.filter((_, idx) => idx !== index),
		}));
	}

	return (
		<div className="flex flex-col gap-6">
			<header className="flex flex-wrap items-center gap-3 rounded-2xl bg-card p-4 shadow-border">
				<Link
					href="/forms"
					aria-label="Back to forms"
					className="grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
				>
					<ChevronLeft className="size-5" />
				</Link>
				<Input
					value={draft.name}
					onChange={(e) => setDraft((c) => ({ ...c, name: e.target.value }))}
					maxLength={FORM_LIMITS.name}
					aria-label="Form name"
					className="h-9 max-w-xs border-transparent bg-transparent text-lg font-semibold tracking-tight shadow-none hover:bg-muted/50 focus-visible:bg-muted/50"
				/>
				<BadgeStatus status={draft.enabled ? "active" : "off"} label={draft.enabled ? "Active" : "Off"} />

				<div className="ml-auto flex flex-wrap items-center gap-2">
					<div className="flex items-center gap-2 rounded-lg px-2 py-1 text-xs text-muted-foreground">
						<span>Accepting</span>
						<Switch
							checked={draft.enabled}
							onCheckedChange={(checked) => setDraft((c) => ({ ...c, enabled: checked }))}
							aria-label="Toggle form enabled"
						/>
					</div>
					<Button variant="outline" size="sm" asChild>
						<a href={snippets.hostedUrl} target="_blank" rel="noopener noreferrer">
							<ExternalLink className="size-3.5" />
							Open hosted form
						</a>
					</Button>
					<Button onClick={handleSave} disabled={isSaving || !isDirty} size="sm">
						{isSaving && <Loader2 className="size-3.5 animate-spin" />}
						{isDirty ? "Save changes" : "Saved"}
					</Button>
					<Button variant="ghost" size="icon-sm" aria-label="Delete form" onClick={() => setDeleteOpen(true)}>
						<Trash2 className="size-4 text-muted-foreground hover:text-destructive" />
					</Button>
				</div>
			</header>

			<Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col gap-4">
				<TabsList className="w-fit rounded-full bg-card p-1 shadow-border">
					<TabsTrigger value="submissions" className="gap-1.5 rounded-full px-4">
						<Inbox className="size-3.5" />
						Submissions
						<span className="text-xs text-muted-foreground tabular-nums">({formatNumber(submissions.length)})</span>
					</TabsTrigger>
					<TabsTrigger value="design" className="gap-1.5 rounded-full px-4">
						<Palette className="size-3.5" />
						Design &amp; Emails
					</TabsTrigger>
					<TabsTrigger value="integrate" className="gap-1.5 rounded-full px-4">
						<Code2 className="size-3.5" />
						Integrate &amp; Test
					</TabsTrigger>
				</TabsList>

				<TabsContent value="submissions" className="flex flex-col gap-4">
					{justTested && (
						<div className="flex items-center justify-between gap-3 rounded-2xl bg-card px-4 py-3 shadow-border animate-enter">
							<div className="flex items-center gap-3">
								<Mascot variant="celebrate" size="xs" animate={false} />
								<div>
									<p className="text-sm font-medium">Test submission received</p>
									<p className="text-xs text-muted-foreground">Your endpoint is live and saving submissions to this inbox.</p>
								</div>
							</div>
							<Button type="button" variant="ghost" size="sm" onClick={() => setJustTested(false)}>
								Dismiss
							</Button>
						</div>
					)}
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div className="flex flex-wrap items-center gap-1.5">
							{[
								{ id: "all", label: "All" },
								{ id: "new", label: "New" },
								{ id: "read", label: "Read" },
								{ id: "spam", label: "Spam" },
							].map((tab) => (
								<Button
									key={tab.id}
									type="button"
									size="sm"
									variant={statusFilter === tab.id ? "default" : "outline"}
									onClick={() => {
										setStatusFilter(tab.id);
										refreshList(tab.id, searchQuery);
									}}
									className="rounded-full"
								>
									{tab.label}
								</Button>
							))}
						</div>
						<div className="flex items-center gap-2">
							<form
								onSubmit={(e) => {
									e.preventDefault();
									refreshList(statusFilter, searchQuery);
								}}
								className="relative"
							>
								<Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
								<Input
									value={searchQuery}
									onChange={(e) => setSearchQuery(e.target.value)}
									placeholder="Search name or email..."
									className="h-9 w-56 pl-8 text-sm"
								/>
							</form>
							<Button variant="outline" size="sm" asChild>
								<a href={`/api/forms/export/${form.id}`} download>
									<Download className="size-3.5" />
									Export CSV
								</a>
							</Button>
						</div>
					</div>

					{submissions.length === 0 ? (
						<div className="flex flex-col items-center gap-3 rounded-2xl bg-card p-10 text-center shadow-border">
							<Inbox className="size-8 text-muted-foreground" />
							<p className="text-sm font-medium">{isFiltering ? "Loading submissions..." : "No submissions yet"}</p>
							<p className="max-w-md text-xs text-pretty text-muted-foreground">
								Share the hosted form link, embed the HTML / fetch snippet, or send a test submission right now.
							</p>
							<div className="mt-1 flex flex-wrap items-center justify-center gap-2">
								<Button type="button" size="sm" onClick={sendTestSubmission} disabled={isTesting}>
									{isTesting && <Loader2 className="size-3.5 animate-spin" />}
									Send test submission
								</Button>
								<Button type="button" size="sm" variant="outline" onClick={() => setActiveTab("integrate")}>
									View embed code
								</Button>
							</div>
						</div>
					) : (
						<div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
							<div className="flex flex-col overflow-hidden rounded-2xl bg-card shadow-border">
								<ul className="divide-y divide-border/60">
									{submissions.map((item) => {
										const isSelected = selectedSubmission?.id === item.id;
										const preview = Object.values(item.data ?? {})
											.map((v) => (v === true ? "Yes" : v === false ? "No" : String(v)))
											.slice(0, 2)
											.join(" · ");
										return (
											<li key={item.id}>
												<button
													type="button"
													onClick={() => setSelectedId(item.id)}
													className={cn(
														"flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors hover:bg-muted/50",
														isSelected && "bg-muted/70"
													)}
												>
													<div className="flex items-center justify-between gap-2">
														<span className="flex min-w-0 items-center gap-2">
															{item.status === "new" && <span className="size-2 shrink-0 rounded-full bg-brand" aria-label="Unread" />}
															<span className="truncate text-sm font-medium">
																{item.submitterName || item.submitterEmail || "Anonymous submission"}
															</span>
														</span>
														<span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
															{formatRelative(item.createdAt)}
														</span>
													</div>
													<p className="truncate text-xs text-muted-foreground">{preview || "Empty payload"}</p>
												</button>
											</li>
										);
									})}
								</ul>
								{nextCursor && (
									<div className="border-t border-border/60 p-2">
										<Button variant="ghost" size="sm" onClick={loadMore} disabled={isFiltering} className="w-full">
											{isFiltering && <Loader2 className="size-3.5 animate-spin" />}
											Load older submissions
										</Button>
									</div>
								)}
							</div>

							{selectedSubmission && (
								<div className="flex flex-col gap-4 rounded-2xl bg-card p-5 shadow-border">
									<div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/60 pb-4">
										<div>
											<h2 className="text-base font-semibold">
												{selectedSubmission.submitterName || selectedSubmission.submitterEmail || "Submission"}
											</h2>
											{selectedSubmission.submitterEmail && (
												<p className="text-sm text-muted-foreground">{selectedSubmission.submitterEmail}</p>
											)}
											<p className="mt-1 text-xs text-muted-foreground">
												Received {formatRelative(selectedSubmission.createdAt)}
												{selectedSubmission.sourceDomain ? ` · from ${selectedSubmission.sourceDomain}` : ""}
											</p>
										</div>
										<div className="flex flex-wrap items-center gap-1.5">
											{selectedSubmission.submitterEmail && (
												<Button size="sm" onClick={() => openReplyDialog(selectedSubmission)}>
													<Reply className="size-3.5" />
													Send email
												</Button>
											)}
											{selectedSubmission.status !== "read" ? (
												<Button
													size="sm"
													variant="outline"
													disabled={isMutatingSub}
													onClick={() => changeSubmissionStatus(selectedSubmission.id, "read")}
												>
													Mark read
												</Button>
											) : (
												<Button
													size="sm"
													variant="outline"
													disabled={isMutatingSub}
													onClick={() => changeSubmissionStatus(selectedSubmission.id, "new")}
												>
													Mark unread
												</Button>
											)}
											{selectedSubmission.status !== "spam" && (
												<Button
													size="sm"
													variant="outline"
													disabled={isMutatingSub}
													onClick={() => changeSubmissionStatus(selectedSubmission.id, "spam")}
												>
													<ShieldAlert className="size-3.5" />
													Spam
												</Button>
											)}
											<Button
												size="icon-sm"
												variant="ghost"
												aria-label="Delete submission"
												disabled={isMutatingSub}
												onClick={() => removeSubmission(selectedSubmission.id)}
											>
												<Trash2 className="size-4 text-muted-foreground hover:text-destructive" />
											</Button>
										</div>
									</div>

									<dl className="divide-y divide-border/60 rounded-xl border border-border/60">
										{Object.entries(selectedSubmission.data ?? {}).map(([key, value]) => {
											const fieldDef = draft.fields.find((f) => f.key === key);
											return (
												<div key={key} className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4">
													<dt className="text-xs font-medium text-muted-foreground">{fieldDef?.label || key}</dt>
													<dd className="text-sm break-words whitespace-pre-wrap">
														{value === true ? "Yes" : value === false ? "No" : String(value)}
													</dd>
												</div>
											);
										})}
									</dl>

									<div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
										{selectedSubmission.alertSentAt && <span>Alert sent {formatRelative(selectedSubmission.alertSentAt)}</span>}
										{selectedSubmission.autoReplySentAt && <span>Auto-reply sent {formatRelative(selectedSubmission.autoReplySentAt)}</span>}
										{selectedSubmission.lastReply?.sentAt && (
											<span>
												Replied &ldquo;{selectedSubmission.lastReply.subject}&rdquo; {formatRelative(selectedSubmission.lastReply.sentAt)}
											</span>
										)}
									</div>
								</div>
							)}
						</div>
					)}
				</TabsContent>

				<TabsContent value="design" className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
					<div className="flex flex-col gap-5">
						<section className="flex flex-col gap-4 rounded-2xl bg-card p-5 shadow-border">
							<div className="flex flex-wrap items-center justify-between gap-2">
								<div>
									<h2 className="text-base font-semibold">Form fields</h2>
									<p className="text-xs text-muted-foreground">Add, reorder, or customize the inputs shown on your form.</p>
								</div>
								<div className="flex flex-wrap gap-1.5">
									{FORM_FIELD_TYPES.map((type) => (
										<Button key={type} type="button" variant="outline" size="sm" onClick={() => addField(type)}>
											<Plus className="size-3" />
											{FIELD_TYPE_LABELS[type]}
										</Button>
									))}
								</div>
							</div>

							<div className="flex flex-col gap-3">
								{draft.fields.map((field, index) => (
									<div key={`${field.key}-${index}`} className="flex flex-col gap-3 rounded-xl border border-border/70 bg-muted/20 p-3.5">
										<div className="flex items-center justify-between gap-2">
											<span className="font-mono text-xs text-muted-foreground">name=&quot;{field.key}&quot;</span>
											<div className="flex items-center gap-1">
												<Button
													type="button"
													variant="ghost"
													size="icon-sm"
													aria-label="Move up"
													disabled={index === 0}
													onClick={() => moveField(index, -1)}
												>
													<ArrowUp className="size-3.5" />
												</Button>
												<Button
													type="button"
													variant="ghost"
													size="icon-sm"
													aria-label="Move down"
													disabled={index === draft.fields.length - 1}
													onClick={() => moveField(index, 1)}
												>
													<ArrowDown className="size-3.5" />
												</Button>
												<Button
													type="button"
													variant="ghost"
													size="icon-sm"
													aria-label="Remove field"
													onClick={() => removeFieldAt(index)}
												>
													<Trash2 className="size-3.5 text-muted-foreground hover:text-destructive" />
												</Button>
											</div>
										</div>
										<div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
											<div className="flex flex-col gap-1">
												<Label className="text-xs">Label</Label>
												<Input
													value={field.label}
													onChange={(e) => updateFieldAt(index, { label: e.target.value })}
													placeholder="Field label"
													className="h-8 text-sm"
												/>
											</div>
											<div className="flex flex-col gap-1">
												<Label className="text-xs">Key (HTML name)</Label>
												<Input
													value={field.key}
													onChange={(e) => updateFieldAt(index, { key: e.target.value })}
													placeholder="email"
													className="h-8 font-mono text-xs"
												/>
											</div>
											<div className="flex flex-col gap-1">
												<Label className="text-xs">Type</Label>
												<select
													value={field.type}
													onChange={(e) => updateFieldAt(index, { type: e.target.value })}
													className="h-8 rounded-md border border-input bg-background px-2 text-sm"
												>
													{FORM_FIELD_TYPES.map((type) => (
														<option key={type} value={type}>
															{FIELD_TYPE_LABELS[type]}
														</option>
													))}
												</select>
											</div>
										</div>
										<div className="flex flex-wrap items-end gap-3">
											{field.type !== "checkbox" && field.type !== "select" && (
												<div className="flex min-w-44 flex-1 flex-col gap-1">
													<Label className="text-xs">Placeholder</Label>
													<Input
														value={field.placeholder}
														onChange={(e) => updateFieldAt(index, { placeholder: e.target.value })}
														className="h-8 text-sm"
													/>
												</div>
											)}
											{field.type === "select" && (
												<div className="flex min-w-44 flex-1 flex-col gap-1">
													<Label className="text-xs">Dropdown options (comma-separated)</Label>
													<Input
														value={field.optionsText}
														onChange={(e) => updateFieldAt(index, { optionsText: e.target.value })}
														placeholder="Sales, Support, Feedback"
														className="h-8 text-sm"
													/>
												</div>
											)}
											<label className="flex h-8 items-center gap-2 text-xs font-medium">
												<input
													type="checkbox"
													checked={field.required}
													onChange={(e) => updateFieldAt(index, { required: e.target.checked })}
													className="size-4 accent-primary"
												/>
												Required
											</label>
										</div>
									</div>
								))}
							</div>
						</section>

						<section className="flex flex-col gap-4 rounded-2xl bg-card p-5 shadow-border">
							<h2 className="text-base font-semibold">Behavior &amp; security</h2>
							<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
								<div className="flex flex-col gap-1.5">
									<Label htmlFor="btn-text">Submit button label</Label>
									<Input
										id="btn-text"
										value={draft.buttonText}
										onChange={(e) => setDraft((c) => ({ ...c, buttonText: e.target.value }))}
									/>
								</div>
								<div className="flex flex-col gap-1.5">
									<Label htmlFor="redirect-url">Redirect URL (optional)</Label>
									<Input
										id="redirect-url"
										value={draft.redirectUrl}
										onChange={(e) => setDraft((c) => ({ ...c, redirectUrl: e.target.value }))}
										placeholder="https://yoursite.com/thank-you"
									/>
								</div>
							</div>
							<div className="flex flex-col gap-1.5">
								<Label htmlFor="success-msg">Success message</Label>
								<Input
									id="success-msg"
									value={draft.successMessage}
									onChange={(e) => setDraft((c) => ({ ...c, successMessage: e.target.value }))}
								/>
							</div>
							<div className="flex flex-col gap-1.5">
								<Label htmlFor="allowed-domains">Allowed websites (optional, one domain per line)</Label>
								<Textarea
									id="allowed-domains"
									rows={2}
									value={draft.allowedDomainsText}
									onChange={(e) => setDraft((c) => ({ ...c, allowedDomainsText: e.target.value }))}
									placeholder="example.com"
								/>
								<p className="text-xs text-muted-foreground">Leave empty to allow submissions from any site.</p>
							</div>
						</section>
					</div>

					<div className="flex flex-col gap-5">
						<section className="flex flex-col gap-4 rounded-2xl bg-card p-5 shadow-border">
							<div className="flex items-center justify-between gap-2">
								<div className="flex items-center gap-2">
									<Bell className="size-4 text-muted-foreground" />
									<div>
										<h2 className="text-base font-semibold">Alert emails</h2>
										<p className="text-xs text-muted-foreground">Get an instant email with all form data on each submission.</p>
									</div>
								</div>
								<Switch
									checked={draft.alert.enabled}
									onCheckedChange={(checked) => setDraft((c) => ({ ...c, alert: { ...c.alert, enabled: checked } }))}
									aria-label="Enable alert emails"
								/>
							</div>
							{draft.alert.enabled && (
								<div className="flex flex-col gap-3 border-t border-border/60 pt-3">
									<div className="flex flex-col gap-1.5">
										<Label htmlFor="alert-subj">Alert subject</Label>
										<Input
											id="alert-subj"
											value={draft.alert.subject}
											onChange={(e) => setDraft((c) => ({ ...c, alert: { ...c.alert, subject: e.target.value } }))}
											placeholder={`New submission: ${draft.name}`}
										/>
									</div>
									<div className="flex flex-col gap-1.5">
										<Label htmlFor="alert-rcpts">Recipients (comma-separated)</Label>
										<Input
											id="alert-rcpts"
											value={draft.alert.recipientsText}
											onChange={(e) => setDraft((c) => ({ ...c, alert: { ...c.alert, recipientsText: e.target.value } }))}
											placeholder={ownerEmail || "owner@example.com"}
										/>
										<p className="text-xs text-muted-foreground">
											Must be the owner ({ownerEmail || "account email"}), an active team member, or an address on your verified sending domain.
										</p>
									</div>
								</div>
							)}
						</section>

						<section className="flex flex-col gap-4 rounded-2xl bg-card p-5 shadow-border">
							<div className="flex items-center justify-between gap-2">
								<div className="flex items-center gap-2">
									<Mail className="size-4 text-muted-foreground" />
									<div>
										<h2 className="text-base font-semibold">Auto-reply to submitter</h2>
										<p className="text-xs text-muted-foreground">Send an automatic confirmation email from your verified domain.</p>
									</div>
								</div>
								<Switch
									checked={draft.autoReply.enabled}
									onCheckedChange={(checked) => setDraft((c) => ({ ...c, autoReply: { ...c.autoReply, enabled: checked } }))}
									aria-label="Enable auto-reply"
								/>
							</div>
							{draft.autoReply.enabled && (
								<div className="flex flex-col gap-3 border-t border-border/60 pt-3">
									{!isSendingEnabled && (
										<p className="rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
											Sending is currently paused in environment config (SENDING_ENABLED=false). Auto-replies will send once enabled.
										</p>
									)}
									<div className="flex flex-col gap-1.5">
										<Label htmlFor="reply-subj">Auto-reply subject</Label>
										<Input
											id="reply-subj"
											value={draft.autoReply.subject}
											onChange={(e) => setDraft((c) => ({ ...c, autoReply: { ...c.autoReply, subject: e.target.value } }))}
										/>
									</div>
									<div className="flex flex-col gap-1.5">
										<Label htmlFor="reply-body">Auto-reply message</Label>
										<Textarea
											id="reply-body"
											rows={4}
											value={draft.autoReply.body}
											onChange={(e) => setDraft((c) => ({ ...c, autoReply: { ...c.autoReply, body: e.target.value } }))}
										/>
									</div>
								</div>
							)}
						</section>

						<section className="flex flex-col gap-4 rounded-2xl bg-card p-5 shadow-border">
							<div className="flex items-center justify-between gap-2">
								<div>
									<h2 className="text-base font-semibold">Sync to Contacts &amp; Automations</h2>
									<p className="text-xs text-muted-foreground">Add submitters with an email into your newsletter contacts list.</p>
								</div>
								<Switch
									checked={draft.contactSync.enabled}
									onCheckedChange={(checked) => setDraft((c) => ({ ...c, contactSync: { ...c.contactSync, enabled: checked } }))}
									aria-label="Enable contact sync"
								/>
							</div>
							{draft.contactSync.enabled && (
								<div className="flex flex-col gap-3 border-t border-border/60 pt-3">
									<div className="flex flex-col gap-1.5">
										<Label htmlFor="sync-tags">Tags to apply (comma-separated)</Label>
										<Input
											id="sync-tags"
											value={draft.contactSync.tagsText}
											onChange={(e) => setDraft((c) => ({ ...c, contactSync: { ...c.contactSync, tagsText: e.target.value } }))}
											placeholder="lead, contact-form"
										/>
									</div>
									<label className="flex items-center gap-2 text-xs font-medium">
										<input
											type="checkbox"
											checked={draft.contactSync.requireConsent}
											onChange={(e) =>
												setDraft((c) => ({ ...c, contactSync: { ...c.contactSync, requireConsent: e.target.checked } }))
											}
											className="size-4 accent-primary"
										/>
										Require a checked &ldquo;consent&rdquo; checkbox field before adding to Contacts
									</label>
								</div>
							)}
						</section>
					</div>
				</TabsContent>

				<TabsContent value="integrate" className="flex flex-col gap-4">
					<div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-card p-4 shadow-border">
						<div>
							<p className="text-sm font-medium">Test your endpoint live</p>
							<p className="text-xs text-muted-foreground">
								Sends a sample JSON payload to <span className="font-mono">/api/forms/{form.accessKey}</span> and opens Submissions.
							</p>
						</div>
						<Button type="button" size="sm" onClick={sendTestSubmission} disabled={isTesting}>
							{isTesting && <Loader2 className="size-3.5 animate-spin" />}
							Send test submission
						</Button>
					</div>

					<div className="grid grid-cols-1 gap-3 md:grid-cols-2">
						<div className="flex items-center justify-between gap-3 rounded-2xl bg-card p-4 shadow-border">
							<div className="min-w-0">
								<p className="text-xs font-medium text-muted-foreground">Access Key</p>
								<p className="truncate font-mono text-sm">{form.accessKey}</p>
							</div>
							<ButtonCopy value={form.accessKey} label="Copy key" hasLabel />
						</div>
						<div className="flex items-center justify-between gap-3 rounded-2xl bg-card p-4 shadow-border">
							<div className="min-w-0">
								<p className="text-xs font-medium text-muted-foreground">POST Endpoint</p>
								<p className="truncate font-mono text-sm">{snippets.endpointUrl}</p>
							</div>
							<ButtonCopy value={snippets.endpointUrl} label="Copy URL" hasLabel />
						</div>
					</div>

					<BlockCode title="HTML <form> snippet (No JavaScript required)" code={snippets.htmlSnippet} hasCopyLabel />
					<BlockCode title="JavaScript / React fetch() example" code={snippets.jsSnippet} hasCopyLabel />
					<BlockCode title="Hosted Form <iframe> embed" code={snippets.iframeSnippet} hasCopyLabel />
				</TabsContent>
			</Tabs>

			<Dialog open={replyOpen} onOpenChange={setReplyOpen}>
				<DialogContent className="sm:max-w-lg">
					<form onSubmit={submitReply} className="flex flex-col gap-4">
						<DialogHeader>
							<DialogTitle>Email {selectedSubmission?.submitterEmail}</DialogTitle>
							<DialogDescription>
								Sent directly from your workspace&apos;s verified sender domain.
							</DialogDescription>
						</DialogHeader>
						<div className="flex flex-col gap-1.5">
							<Label htmlFor="manual-reply-subj">Subject</Label>
							<Input
								id="manual-reply-subj"
								value={replySubject}
								onChange={(e) => setReplySubject(e.target.value)}
								required
							/>
						</div>
						<div className="flex flex-col gap-1.5">
							<Label htmlFor="manual-reply-body">Message</Label>
							<Textarea
								id="manual-reply-body"
								rows={6}
								value={replyBody}
								onChange={(e) => setReplyBody(e.target.value)}
								required
							/>
						</div>
						<DialogFooter>
							<DialogClose asChild>
								<Button type="button" variant="outline">
									Cancel
								</Button>
							</DialogClose>
							<Button type="submit" disabled={isReplying}>
								{isReplying ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
								Send email
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>

			<Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Delete &ldquo;{form.name}&rdquo;?</DialogTitle>
						<DialogDescription>
							Its public endpoint (/api/forms/{form.accessKey}) and hosted form will stop accepting submissions immediately.
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<DialogClose asChild>
							<Button type="button" variant="outline">
								Cancel
							</Button>
						</DialogClose>
						<Button type="button" variant="destructive" disabled={isDeleting} onClick={handleDeleteForm}>
							{isDeleting && <Loader2 className="size-4 animate-spin" />}
							Delete form
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}
