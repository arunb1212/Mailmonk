"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowRight, Code2, Loader2, Mail, MessageSquare, Users } from "lucide-react";
import { createForm } from "@/app/(app)/forms/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FORM_LIMITS, FORM_TEMPLATES } from "@/lib/form-rules";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const ICONS = {
	contact: Mail,
	lead: Users,
	feedback: MessageSquare,
	blank: Code2,
};

export default function DialogNewForm({ newsletterId, children }) {
	const [isOpen, setIsOpen] = useState(false);
	const [selectedTemplate, setSelectedTemplate] = useState(FORM_TEMPLATES[0].id);
	const [name, setName] = useState(FORM_TEMPLATES[0].name);
	const [isCustomName, setIsCustomName] = useState(false);
	const [isPending, startTransition] = useTransition();

	function pickTemplate(template) {
		setSelectedTemplate(template.id);
		if (!isCustomName) setName(template.name);
	}

	function handleCreate(event) {
		event.preventDefault();
		startTransition(async () => {
			const result = await createForm(newsletterId, selectedTemplate, name.trim() || undefined);
			if (result?.error) toast.error(result.error);
		});
	}

	return (
		<Dialog open={isOpen} onOpenChange={setIsOpen}>
			<DialogTrigger asChild>{children}</DialogTrigger>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>New custom form</DialogTitle>
					<DialogDescription>
						Choose a starter template, name your form, and get an instant POST endpoint, hosted link, and embed code.
					</DialogDescription>
				</DialogHeader>
				{!newsletterId ? (
					<div className="flex flex-col gap-4 rounded-xl bg-muted/40 p-4 shadow-border">
						<p className="text-sm text-pretty text-muted-foreground">
							Set up your first workspace newsletter before creating a form.
						</p>
						<div>
							<Button asChild onClick={() => setIsOpen(false)}>
								<Link href="/welcome">Set up newsletter</Link>
							</Button>
						</div>
					</div>
				) : (
					<form onSubmit={handleCreate} className="flex flex-col gap-4">
						<div className="flex flex-col gap-1.5">
							<Label htmlFor="new-form-name">Form name</Label>
							<Input
								id="new-form-name"
								value={name}
								maxLength={FORM_LIMITS.name}
								onChange={(e) => {
									setName(e.target.value);
									setIsCustomName(true);
								}}
								placeholder="e.g. Support inquiry"
								autoFocus
							/>
						</div>

						<div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
							{FORM_TEMPLATES.map((template) => {
								const Icon = ICONS[template.id] ?? Mail;
								const active = selectedTemplate === template.id;
								const fieldPreview = template.fields.map((f) => f.label).slice(0, 3).join(" · ");
								return (
									<button
										key={template.id}
										type="button"
										disabled={isPending}
										onClick={() => pickTemplate(template)}
										className={cn(
											"flex flex-col items-start gap-2 rounded-xl p-3.5 text-left transition-all duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
											active
												? "bg-brand/8 shadow-[0_0_0_1.5px_var(--brand)]"
												: "bg-muted/40 shadow-border hover:bg-muted/70"
										)}
									>
										<span className="flex w-full items-center justify-between gap-2">
											<span className="grid size-7 place-items-center rounded-lg bg-background shadow-border">
												<Icon className={cn("size-3.5", active ? "text-brand" : "text-foreground")} aria-hidden="true" />
											</span>
											<span className="text-[11px] text-muted-foreground tabular-nums">{template.fields.length} fields</span>
										</span>
										<span className="text-sm font-medium">{template.name}</span>
										<span className="text-xs leading-relaxed text-pretty text-muted-foreground">{fieldPreview}</span>
									</button>
								);
							})}
						</div>

						<div className="flex items-center justify-end gap-2 pt-1">
							<Button type="button" variant="outline" onClick={() => setIsOpen(false)} disabled={isPending}>
								Cancel
							</Button>
							<Button type="submit" disabled={isPending} className="bg-brand text-brand-foreground hover:bg-brand-deep">
								{isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
								Create form
								{!isPending && <ArrowRight data-icon="inline-end" />}
							</Button>
						</div>
					</form>
				)}
			</DialogContent>
		</Dialog>
	);
}
