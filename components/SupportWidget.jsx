"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, Check, Clock, Code2, Copy, LifeBuoy, Mail, MessageCircle, ShieldCheck, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";

const QUICK_LINKS = [
	{ href: "/help/getting-started", label: "Getting started", hint: "First domain & send", icon: BookOpen },
	{ href: "/help/importing-contacts", label: "Import & migration", hint: "Mailchimp / CSV guides", icon: Upload },
	{ href: "/appeal", label: "Fair-play & appeal", hint: "Warnings, pause & export", icon: ShieldCheck },
	{ href: "/docs", label: "API & MCP docs", hint: "REST endpoints & keys", icon: Code2 },
];

// Built-in, zero-lock-in support widget for signed-in dashboard pages.
// Shows the human support email, stated reply SLA, optional external live-chat link, and help shortcuts.
export default function SupportWidget({ supportEmail = "hello@trymailmonk.com", chatUrl = null }) {
	const [copied, setCopied] = useState(false);

	async function copyEmail() {
		try {
			await navigator.clipboard.writeText(supportEmail);
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		} catch {
			// Ignore clipboard failures in restricted contexts.
		}
	}

	return (
		<div data-support-chat className="fixed right-5 bottom-5 z-40 print:hidden">
			<Dialog>
				<DialogTrigger asChild>
					<Button
						type="button"
						variant="outline"
						size="sm"
						aria-label="Open MailMonk support"
						className="h-10 gap-2 rounded-full bg-card px-4 shadow-float transition-transform hover:-translate-y-0.5"
					>
						<LifeBuoy className="size-4 text-brand" aria-hidden="true" />
						<span className="font-medium">Support</span>
					</Button>
				</DialogTrigger>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle className="flex items-center gap-2">
							<LifeBuoy className="size-4.5 text-brand" aria-hidden="true" />
							MailMonk Support
						</DialogTitle>
						<DialogDescription>
							Real human support on every plan — no ticket mazes or bot dead-ends.
						</DialogDescription>
					</DialogHeader>

					<div className="flex flex-col gap-4 pt-1">
						<div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-800 dark:text-emerald-300">
							<Clock className="size-3.5 shrink-0" aria-hidden="true" />
							<span>First human reply within 1 business day</span>
						</div>

						<div className="flex flex-col gap-2 rounded-2xl border border-border/70 bg-secondary/40 p-3.5">
							<p className="text-xs font-medium text-muted-foreground">Email our team directly</p>
							<div className="flex items-center justify-between gap-2">
								<a
									href={`mailto:${supportEmail}`}
									className="inline-flex min-w-0 items-center gap-2 truncate text-sm font-medium text-foreground underline-offset-4 hover:underline"
								>
									<Mail className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
									<span className="truncate">{supportEmail}</span>
								</a>
								<Button type="button" variant="outline" size="sm" onClick={copyEmail} className="shrink-0 gap-1.5">
									{copied ? <Check className="size-3.5 text-emerald-600" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
									{copied ? "Copied" : "Copy"}
								</Button>
							</div>
							{chatUrl && (
								<Button asChild size="sm" className="mt-1 w-full gap-2 rounded-full">
									<a href={chatUrl} target="_blank" rel="noopener noreferrer">
										<MessageCircle className="size-4" aria-hidden="true" />
										Open live chat
									</a>
								</Button>
							)}
						</div>

						<div className="flex flex-col gap-2">
							<p className="text-xs font-medium text-muted-foreground">Quick help</p>
							<div className="grid grid-cols-2 gap-2">
								{QUICK_LINKS.map(({ href, label, hint, icon: Icon }) => (
									<Link
										key={href}
										href={href}
										className="flex flex-col gap-1 rounded-xl border border-border/70 bg-card p-3 transition-colors hover:bg-secondary/60"
									>
										<Icon className="size-4 text-brand" aria-hidden="true" />
										<span className="text-xs font-semibold text-foreground">{label}</span>
										<span className="text-[11px] text-muted-foreground">{hint}</span>
									</Link>
								))}
							</div>
						</div>
					</div>
				</DialogContent>
			</Dialog>
		</div>
	);
}
