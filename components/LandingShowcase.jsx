"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
	ArrowRight,
	BarChart3,
	CheckCircle2,
	ClipboardList,
	Clock,
	GitBranch,
	Mail,
	Send,
	ShieldCheck,
	Sparkles,
	Terminal,
	Users,
	Workflow,
} from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
	{
		id: "dashboard",
		label: "Dashboard",
		icon: BarChart3,
		caption: "Your main MailMonk workspace: subscribers, open & click rates, daily sending volume, and deliverability health in one view.",
	},
	{
		id: "campaigns",
		label: "Campaigns",
		icon: Send,
		caption: "Draft newsletters, schedule sends by time zone, preview before launch, and track opens & clicks on every issue.",
	},
	{
		id: "automations",
		label: "Automations",
		icon: Workflow,
		caption: "Set up welcome drips and follow-ups visually using triggers, time delays, and open/click branches.",
	},
	{
		id: "forms",
		label: "Forms",
		icon: ClipboardList,
		caption: "Built-in website signup and contact forms with an inbox, automatic replies, and subscriber syncing.",
	},
	{
		id: "admin",
		label: "Admin",
		icon: ShieldCheck,
		caption: "Manage team access, allowlists, sending reputation alerts, bounce guards, and audit logs from /admin.",
	},
	{
		id: "api",
		label: "API & MCP",
		icon: Terminal,
		caption: "Use every MailMonk feature from scripts or AI assistants like ChatGPT, Claude, and Cursor via /api/v1 and /mcp.",
	},
];

const DASHBOARD_GUIDE = [
	{
		title: "1. Subscribers & Newsletters",
		detail: "See total active subscribers, recent growth, and switch between your newsletters in one click.",
	},
	{
		title: "2. Sends, Opens & Clicks",
		detail: "Check how many emails went out, delivery rate, open rate, and clicks across any date range.",
	},
	{
		title: "3. Deliverability & Quick Links",
		detail: "Watch bounce & complaint safety limits, check your sender domain, or jump straight to automations, forms, and API keys.",
	},
];

const CAMPAIGNS_GUIDE = [
	{
		title: "Write cleanly without clutter",
		detail: "Draft issues using headings, buttons, images, merge tags ({{first_name}}), and custom HTML.",
	},
	{
		title: "Automatic pre-send safety checks",
		detail: "Send yourself a test email and catch broken links before mailing your whole subscriber list.",
	},
	{
		title: "Live status & reader archive",
		detail: "Track drafts, scheduled sends, and sent issues alongside a fast public archive page for every newsletter.",
	},
];

const FLOW_NODES = [
	{
		id: "trigger",
		kind: "Trigger",
		title: "Subscriber Joins List",
		detail: "Starts automatically when a reader signs up or submits a MailMonk form",
		stat: "1,420 entered",
		icon: Users,
	},
	{
		id: "wait",
		kind: "Delay",
		title: "Wait 2 days",
		detail: "Respects each subscriber's time zone before sending the next step",
		stat: "38 waiting",
		icon: Clock,
	},
	{
		id: "branch",
		kind: "Condition",
		title: "Opened welcome email?",
		detail: "Sends a follow-up automatically depending on whether the reader opened",
		stat: "74% opened",
		icon: GitBranch,
	},
	{
		id: "send",
		kind: "Email",
		title: "Deliver Getting-Started Guide",
		detail: "Paced safely with automatic warm-up and one-click unsubscribe included",
		stat: "99.4% delivered",
		icon: Send,
	},
];

const SUBMISSIONS = [
	{
		id: "sub-1",
		name: "Ada Lovelace",
		email: "ada@analytical.org",
		topic: "Newsletter migration",
		status: "Auto-replied",
		source: "trymailmonk.com",
		message: "Looking to import 18k subscribers from CSV and enable double opt-in plus welcome emails.",
	},
	{
		id: "sub-2",
		name: "Rohan Mehta",
		email: "rohan@buildcraft.in",
		topic: "API & MCP workflow",
		status: "Unread",
		source: "buildcraft.in",
		message: "Can our team draft and schedule weekly product digests directly through Claude MCP?",
	},
	{
		id: "sub-3",
		name: "Claire Martin",
		email: "claire@studio-nord.fr",
		topic: "Domain verification",
		status: "Synced · Subscriber",
		source: "studio-nord.fr",
		message: "Verified DKIM and Return-Path in two minutes and scheduled our first campaign.",
	},
];

const API_SNIPPETS = {
	campaign: {
		label: "Send Campaign",
		cmd: `curl -X POST "https://trymailmonk.com/api/v1/campaigns" \\
  -H "Authorization: Bearer $MAILMONK_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"subject":"Issue #15","status":"scheduled","scheduledAt":"2026-12-14T09:00:00Z"}'`,
		res: `{
  "id": "cmp_6812f9a4...",
  "status": "scheduled",
  "recipients": 4280,
  "deliverabilityChecks": "passed"
}`,
	},
	form: {
		label: "Website Form",
		cmd: `curl -X POST "https://trymailmonk.com/api/v1/forms" \\
  -H "Authorization: Bearer $MAILMONK_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"template":"contact","name":"Website Inquiry"}'`,
		res: `{
  "id": "frm_7b9d4c21...",
  "accessKey": "mmf_7b9d4c21...",
  "autoReply": { "enabled": true },
  "contactSync": { "enabled": true, "tags": ["website-lead"] }
}`,
	},
	mcp: {
		label: "MCP Tools",
		cmd: `claude mcp add --transport http mailmonk https://trymailmonk.com/mcp \\
  --header "Authorization: Bearer $MAILMONK_API_KEY"`,
		res: `✓ Connected to MailMonk MCP (38 tools)
→ create_campaign({ subject: "Weekly Update", preflight: true })
→ create_automation({ name: "Welcome Series", trigger: "signup" })`,
	},
};

// Interactive workspace showcase pairing real Dashboard, Campaigns, and Admin screens with Automations, Forms, and API/MCP previews.
export default function LandingShowcase() {
	const [activeId, setActiveId] = useState("dashboard");
	const [selectedNodeId, setSelectedNodeId] = useState("trigger");
	const [selectedSubId, setSelectedSubId] = useState("sub-1");
	const [apiMode, setApiMode] = useState("campaign");

	const active = TABS.find((tab) => tab.id === activeId) ?? TABS[0];
	const activeNode = FLOW_NODES.find((node) => node.id === selectedNodeId) ?? FLOW_NODES[0];
	const activeSub = SUBMISSIONS.find((item) => item.id === selectedSubId) ?? SUBMISSIONS[0];
	const activeApi = API_SNIPPETS[apiMode];

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div role="tablist" aria-label="MailMonk workspace screens" className="inline-flex flex-wrap items-center gap-1 rounded-full bg-card p-1.5 shadow-border">
					{TABS.map(({ id, label, icon: Icon }) => {
						const isActive = id === active.id;
						return (
							<button
								key={id}
								type="button"
								role="tab"
								aria-selected={isActive}
								onClick={() => setActiveId(id)}
								className={cn(
									"inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/30 sm:px-4 sm:text-sm",
									isActive
										? "bg-primary text-primary-foreground shadow-xs"
										: "text-muted-foreground hover:bg-secondary hover:text-foreground"
								)}
							>
								<Icon className="size-3.5" aria-hidden="true" />
								{label}
							</button>
						);
					})}
				</div>
				<p className="text-xs text-muted-foreground sm:text-sm">{active.caption}</p>
			</div>

			<div className="overflow-hidden rounded-3xl bg-card p-2 shadow-float sm:p-3">
				<div className="flex items-center justify-between border-b border-border/60 px-3 pt-1 pb-2.5">
					<div className="flex items-center gap-1.5" aria-hidden="true">
						<span className="size-2.5 rounded-full bg-border" />
						<span className="size-2.5 rounded-full bg-border" />
						<span className="size-2.5 rounded-full bg-border" />
					</div>
					<span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-0.5 font-mono text-[11px] text-muted-foreground">
						<span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
						trymailmonk.com · {active.label}
					</span>
					<Link href="/signin" className="inline-flex items-center gap-1 text-xs font-medium text-foreground hover:text-brand">
						Open app
						<ArrowRight className="size-3" aria-hidden="true" />
					</Link>
				</div>

				{active.id === "dashboard" && (
					<div className="flex flex-col gap-3 animate-fade-in">
						<div className="relative overflow-hidden rounded-2xl border border-border/50 bg-background">
							<Image
								src="/screenshots/overview.png"
								alt="MailMonk Dashboard showing active subscribers, emails sent, open and click rates, sending volume, deliverability health, and API quick cards"
								width={1440}
								height={900}
								className="block h-auto w-full object-cover object-top"
							/>
						</div>
						<div className="grid gap-2.5 pt-1 sm:grid-cols-3">
							{DASHBOARD_GUIDE.map((item) => (
								<div key={item.title} className="rounded-2xl bg-secondary/70 p-3.5">
									<p className="font-heading text-xs font-semibold text-foreground">{item.title}</p>
									<p className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.detail}</p>
								</div>
							))}
						</div>
					</div>
				)}

				{active.id === "campaigns" && (
					<div className="flex flex-col gap-3 animate-fade-in">
						<div className="relative overflow-hidden rounded-2xl border border-border/50 bg-background">
							<Image
								src="/screenshots/campaigns.png"
								alt="MailMonk Campaigns list showing scheduled issues, drafts, sent recipient counts, open rates, and click rates"
								width={1440}
								height={900}
								className="block h-auto w-full object-cover object-top"
							/>
						</div>
						<div className="grid gap-2.5 pt-1 sm:grid-cols-3">
							{CAMPAIGNS_GUIDE.map((item) => (
								<div key={item.title} className="rounded-2xl bg-secondary/70 p-3.5">
									<p className="font-heading text-xs font-semibold text-foreground">{item.title}</p>
									<p className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.detail}</p>
								</div>
							))}
						</div>
					</div>
				)}

				{active.id === "automations" && (
					<div className="rounded-2xl border border-border/60 bg-background p-4 sm:p-6">
						<div className="grid gap-4 animate-fade-in lg:grid-cols-12">
							<div className="grid gap-3 sm:grid-cols-2 lg:col-span-8">
								{FLOW_NODES.map((node, index) => {
									const Icon = node.icon;
									const isSelected = node.id === activeNode.id;
									return (
										<button
											key={node.id}
											type="button"
											onClick={() => setSelectedNodeId(node.id)}
											className={cn(
												"flex flex-col gap-2.5 rounded-2xl border p-4 text-left transition-all duration-150 outline-none",
												isSelected
													? "border-brand bg-card shadow-border-hover ring-2 ring-brand/20"
													: "border-border/70 bg-card/80 hover:border-border hover:bg-card"
											)}
										>
											<div className="flex items-center justify-between text-xs">
												<span className="inline-flex items-center gap-1.5 font-medium text-brand">
													<Icon className="size-3.5" aria-hidden="true" />
													Step {index + 1} · {node.kind}
												</span>
												<span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
													{node.stat}
												</span>
											</div>
											<p className="font-heading text-sm font-semibold">{node.title}</p>
											<p className="text-xs text-muted-foreground">{node.detail}</p>
										</button>
									);
								})}
							</div>

							<div className="flex flex-col justify-between gap-4 rounded-2xl bg-zinc-950 p-5 text-white lg:col-span-4">
								<div className="flex flex-col gap-2">
									<span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
										<Sparkles className="size-3" aria-hidden="true" />
										Step Inspector
									</span>
									<h3 className="font-heading text-lg font-bold tracking-tight">{activeNode.title}</h3>
									<p className="text-xs leading-relaxed text-white/75">{activeNode.detail}</p>
								</div>
								<div className="rounded-xl bg-white/8 p-3 font-mono text-[11px] text-white/90">
									<div>status: &quot;on&quot;</div>
									<div>throughput: &quot;{activeNode.stat}&quot;</div>
									<div>quiet_hours: respected</div>
								</div>
							</div>
						</div>
					</div>
				)}

				{active.id === "forms" && (
					<div className="rounded-2xl border border-border/60 bg-background p-4 sm:p-6">
						<div className="grid gap-4 animate-fade-in lg:grid-cols-12">
							<div className="flex flex-col gap-2.5 rounded-2xl bg-card p-4 shadow-border lg:col-span-6">
								<div className="flex items-center justify-between px-1">
									<span className="text-xs font-semibold text-foreground">Built-in Submissions Inbox</span>
									<span className="rounded-full bg-secondary px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
										HTML / React / iframe
									</span>
								</div>
								<div className="flex flex-col gap-2">
									{SUBMISSIONS.map((sub) => {
										const isSelected = sub.id === activeSub.id;
										return (
											<button
												key={sub.id}
												type="button"
												onClick={() => setSelectedSubId(sub.id)}
												className={cn(
													"flex flex-col gap-1 rounded-xl border p-3 text-left transition-colors outline-none",
													isSelected
														? "border-brand bg-brand/[0.04]"
														: "border-border/70 bg-secondary/40 hover:bg-secondary"
												)}
											>
												<div className="flex items-center justify-between gap-2">
													<span className="text-xs font-semibold text-foreground">{sub.name}</span>
													<span className="rounded-full bg-card px-2 py-0.5 text-[10px] font-medium text-muted-foreground shadow-2xs">
														{sub.status}
													</span>
												</div>
												<span className="text-[11px] text-muted-foreground">
													{sub.email} · {sub.topic}
												</span>
											</button>
										);
									})}
								</div>
							</div>

							<div className="flex flex-col justify-between gap-4 rounded-2xl bg-card p-5 shadow-border lg:col-span-6">
								<div className="flex flex-col gap-2">
									<div className="flex items-center justify-between gap-2">
										<span className="text-xs font-medium text-brand">{activeSub.source}</span>
										<span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
											<CheckCircle2 className="size-3.5" aria-hidden="true" />
											{activeSub.status}
										</span>
									</div>
									<h3 className="font-heading text-base font-bold">{activeSub.name}</h3>
									<p className="rounded-xl bg-secondary/70 p-3 text-xs leading-relaxed text-foreground">
										&ldquo;{activeSub.message}&rdquo;
									</p>
								</div>
								<div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
									<span className="inline-flex items-center gap-1.5">
										<Mail className="size-3.5 text-brand" aria-hidden="true" />
										Auto-reply + owner alert + contact sync
									</span>
									<span>Formula-safe CSV ready</span>
								</div>
							</div>
						</div>
					</div>
				)}

				{active.id === "admin" && (
					<div className="flex flex-col gap-3 animate-fade-in">
						<div className="relative overflow-hidden rounded-2xl border border-border/50 bg-background">
							<Image
								src="/screenshots/admin.png"
								alt="MailMonk Admin console showing total accounts, sending volume chart, bounce/complaint monitoring, and recent campaigns"
								width={1440}
								height={900}
								className="block h-auto w-full object-cover object-top"
							/>
						</div>
						<div className="grid gap-2.5 pt-1 sm:grid-cols-3">
							<div className="rounded-2xl bg-secondary/70 p-3.5">
								<p className="font-heading text-xs font-semibold text-foreground">Global Bounce &amp; Complaint Guard</p>
								<p className="mt-1 text-xs leading-relaxed text-muted-foreground">Spot risky campaigns immediately across accounts before sender reputation degrades.</p>
							</div>
							<div className="rounded-2xl bg-secondary/70 p-3.5">
								<p className="font-heading text-xs font-semibold text-foreground">Invite Allowlist &amp; Tiers</p>
								<p className="mt-1 text-xs leading-relaxed text-muted-foreground">Control beta sign-ins by allowlist, assign tiers, or pause/unblock senders anytime.</p>
							</div>
							<div className="rounded-2xl bg-secondary/70 p-3.5">
								<p className="font-heading text-xs font-semibold text-foreground">Full Audit Trail</p>
								<p className="mt-1 text-xs leading-relaxed text-muted-foreground">Every admin action, team invite, and workspace change is logged cleanly.</p>
							</div>
						</div>
					</div>
				)}

				{active.id === "api" && (
					<div className="rounded-2xl border border-border/60 bg-background p-4 sm:p-6">
						<div className="flex flex-col gap-4 animate-fade-in">
							<div className="flex flex-wrap gap-2">
								{Object.entries(API_SNIPPETS).map(([key, item]) => (
									<button
										key={key}
										type="button"
										onClick={() => setApiMode(key)}
										className={cn(
											"rounded-full px-3.5 py-1 text-xs font-medium transition-colors",
											apiMode === key
												? "bg-primary text-primary-foreground"
												: "bg-card text-muted-foreground shadow-border hover:text-foreground"
										)}
									>
										{item.label}
									</button>
								))}
							</div>
							<div className="grid gap-3 lg:grid-cols-2">
								<pre className="overflow-x-auto rounded-2xl bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-100">
									<code>{activeApi.cmd}</code>
								</pre>
								<pre className="overflow-x-auto rounded-2xl bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-emerald-300">
									<code>{activeApi.res}</code>
								</pre>
							</div>
						</div>
					</div>
				)}
			</div>
		</div>
	);
}
