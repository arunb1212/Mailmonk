"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Code2, Loader2, Mail, MessageSquare, Users } from "lucide-react";
import { createForm } from "@/app/(app)/forms/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FORM_TEMPLATES } from "@/lib/form-rules";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const ICONS = {
	contact: Mail,
	lead: Users,
	feedback: MessageSquare,
	blank: Code2,
};

export default function DialogNewForm({ newsletterId, canAutoCreate = true, children }) {
	const [isOpen, setIsOpen] = useState(false);
	const [pendingId, setPendingId] = useState(null);
	const [isPending, startTransition] = useTransition();

	function start(templateId) {
		setPendingId(templateId);
		startTransition(async () => {
			const result = await createForm(newsletterId, templateId);
			if (result?.error) toast.error(result.error);
		});
	}

	return (
		<Dialog open={isOpen} onOpenChange={setIsOpen}>
			<DialogTrigger asChild>{children}</DialogTrigger>
			<DialogContent aria-describedby={undefined} className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>New custom form</DialogTitle>
				</DialogHeader>
				{!canAutoCreate ? (
					<div className="flex flex-col gap-4 rounded-xl bg-muted/40 p-4 shadow-border">
						<p className="text-sm text-pretty text-muted-foreground">
							Add a sending domain first so your forms have an address to send alerts and auto-replies from.
						</p>
						<div>
							<Button asChild onClick={() => setIsOpen(false)}>
								<Link href="/domains">Add a domain</Link>
							</Button>
						</div>
					</div>
				) : (
					<div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
					{FORM_TEMPLATES.map((template) => {
						const Icon = ICONS[template.id] ?? Mail;
						const starting = isPending && pendingId === template.id;
						return (
							<button
								key={template.id}
								type="button"
								disabled={isPending}
								onClick={() => start(template.id)}
								className={cn(
									"flex flex-col items-start gap-2 rounded-xl bg-muted/40 p-4 text-left shadow-border transition-colors duration-150 outline-none hover:bg-muted/70 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none",
									isPending && !starting && "opacity-50"
								)}
							>
								<span className="flex w-full items-center justify-between">
									<span className="grid size-8 place-items-center rounded-lg bg-background shadow-border">
										<Icon className="size-4 text-foreground" aria-hidden="true" />
									</span>
									{starting && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden="true" />}
								</span>
								<span className="text-sm font-medium">{template.name}</span>
								<span className="text-xs leading-relaxed text-pretty text-muted-foreground">{template.description}</span>
							</button>
						);
					})}
				</div>
				)}
			</DialogContent>
		</Dialog>
	);
}
