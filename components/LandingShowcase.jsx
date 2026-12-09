"use client";

import { useState } from "react";
import Image from "next/image";
import { BarChart3, Send, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
	{
		id: "overview",
		label: "Overview Dashboard",
		icon: BarChart3,
		src: "/screenshots/overview.png",
		alt: "MailMonk Overview dashboard showing subscriber growth, open and click rates, and deliverability health",
		caption: "Monitor active subscribers, open & click rates, bounce thresholds, and sender health in one clear bento view.",
	},
	{
		id: "campaigns",
		label: "Campaigns & Sending",
		icon: Send,
		src: "/screenshots/campaigns.png",
		alt: "MailMonk Campaigns screen showing drafts, scheduled issues, and sent performance",
		caption: "Write issues cleanly, schedule ahead, inspect delivery status, and track opens & clicks on every send.",
	},
	{
		id: "admin",
		label: "Admin & Access Control",
		icon: ShieldCheck,
		src: "/screenshots/admin.png",
		alt: "MailMonk Admin console showing workspace metrics, volume chart, and recent campaigns",
		caption: "Manage beta allowlists, manual plan tiers, pause/unblock controls, and a full audit log from /admin.",
	},
];

// Interactive screenshot viewer framed cleanly in the Finexy/MailMonk card surface.
export default function LandingShowcase() {
	const [activeId, setActiveId] = useState("overview");
	const active = TABS.find((tab) => tab.id === activeId) ?? TABS[0];

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div role="tablist" aria-label="App screenshots" className="inline-flex flex-wrap items-center gap-1 rounded-full bg-card p-1.5 shadow-border">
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
									"inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/30 sm:text-sm",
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
					<span className="rounded-full bg-secondary px-3 py-0.5 font-mono text-[11px] text-muted-foreground">
						app.mailmonk.ai · {active.label}
					</span>
					<span className="w-10" aria-hidden="true" />
				</div>
				<div className="relative overflow-hidden rounded-2xl border border-border/50 bg-background">
					<Image
						src={active.src}
						alt={active.alt}
						width={1440}
						height={900}
						className="block h-auto w-full object-cover object-top"
					/>
				</div>
			</div>
		</div>
	);
}
