"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Filter } from "lucide-react";
import BadgeStatus from "@/components/BadgeStatus";
import InputSearch from "@/components/InputSearch";
import TextEmpty from "@/components/TextEmpty";
import ThumbnailCampaign from "@/components/ThumbnailCampaign";
import TimeLocal from "@/components/TimeLocal";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatNumber, formatRate, formatRelative } from "@/lib/format";

const SCHEDULED_FORMAT = { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" };
const STATUS_OPTIONS = ["all", "sent", "scheduled", "sending", "paused", "draft"];

// Searchable and filterable Recent Campaigns bento card for the Overview dashboard.
export default function CardRecentCampaigns({ campaigns, newsletter }) {
	const [query, setQuery] = useState("");
	const [status, setStatus] = useState("all");

	const filtered = useMemo(() => {
		const term = query.trim().toLowerCase();
		return campaigns.filter((campaign) => {
			if (status !== "all" && campaign.status !== status) return false;
			if (!term) return true;
			return (campaign.subject || "Untitled").toLowerCase().includes(term);
		});
	}, [campaigns, query, status]);

	return (
		<div className="flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-border sm:p-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="flex items-center gap-2.5">
					<h2 className="font-heading text-base font-semibold tracking-tight">Recent Campaigns</h2>
					<Link
						href="/campaigns"
						className="inline-flex items-center gap-0.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
					>
						View all
						<ArrowUpRight className="size-3.5" />
					</Link>
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<InputSearch
						value={query}
						onChange={setQuery}
						placeholder="Search campaigns"
						aria-label="Search recent campaigns"
						className="w-44 sm:w-52 [&_input]:h-9 [&_input]:rounded-full [&_input]:text-xs"
					/>
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<Button variant="outline" size="sm" className="h-9 gap-1.5 rounded-full px-3.5 text-xs">
								<Filter className="size-3.5" aria-hidden="true" />
								{status === "all" ? "Filter" : status}
							</Button>
						</DropdownMenuTrigger>
						<DropdownMenuContent align="end" className="w-36 rounded-2xl p-1">
							<DropdownMenuRadioGroup value={status} onValueChange={setStatus}>
								{STATUS_OPTIONS.map((option) => (
									<DropdownMenuRadioItem key={option} value={option} className="rounded-xl capitalize">
										{option}
									</DropdownMenuRadioItem>
								))}
							</DropdownMenuRadioGroup>
						</DropdownMenuContent>
					</DropdownMenu>
				</div>
			</div>

			{filtered.length === 0 ? (
				<div className="rounded-2xl border border-dashed border-border/80 bg-secondary/40 px-4 py-8 text-center text-sm text-muted-foreground">
					{campaigns.length === 0 ? "No campaigns yet — create your first campaign to get started." : "No matching campaigns."}
				</div>
			) : (
				<div className="overflow-hidden rounded-2xl border border-border/70">
					<Table>
						<TableHeader>
							<TableRow className="hover:bg-transparent">
								<TableHead className="pl-4">Campaign</TableHead>
								<TableHead>Status</TableHead>
								<TableHead className="hidden text-right md:table-cell">Recipients</TableHead>
								<TableHead className="hidden text-right sm:table-cell">Opens</TableHead>
								<TableHead className="hidden text-right md:table-cell">Clicks</TableHead>
								<TableHead className="pr-4 text-right">Date</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{filtered.map((campaign) => {
								const reached = campaign.stats.delivered || campaign.stats.sent;
								const date = campaign.sentAt || campaign.startedAt;
								return (
									<TableRow key={campaign.id} className="relative">
										<TableCell className="max-w-0 py-3 pl-4 sm:w-2/5">
											<div className="flex min-w-0 items-center gap-3">
												<ThumbnailCampaign campaign={campaign} newsletter={newsletter} width={40} height={26} hasBadge={false} />
												<Link href={`/campaigns/${campaign.id}`} className="min-w-0 truncate font-medium after:absolute after:inset-0">
													{campaign.subject || "Untitled"}
												</Link>
											</div>
										</TableCell>
										<TableCell>
											<BadgeStatus status={campaign.status} label={campaign.isWebOnly ? "Published" : null} />
										</TableCell>
										<TableCell className="hidden text-right tabular-nums md:table-cell">
											{campaign.stats.recipients ? formatNumber(campaign.stats.recipients) : <TextEmpty />}
										</TableCell>
										<TableCell className="hidden text-right tabular-nums sm:table-cell">
											{formatRate(campaign.stats.opened, reached) ?? <TextEmpty />}
										</TableCell>
										<TableCell className="hidden text-right tabular-nums md:table-cell">
											{formatRate(campaign.stats.clicked, reached) ?? <TextEmpty />}
										</TableCell>
										<TableCell className="pr-4 text-right text-xs text-muted-foreground tabular-nums">
											{campaign.status === "scheduled" && campaign.scheduledAt ? (
												<TimeLocal value={campaign.scheduledAt} options={SCHEDULED_FORMAT} />
											) : date ? (
												formatDate(date)
											) : (
												formatRelative(campaign.updatedAt)
											)}
										</TableCell>
									</TableRow>
								);
							})}
						</TableBody>
					</Table>
				</div>
			)}
		</div>
	);
}
