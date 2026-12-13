import { Suspense } from "react";
import { cookies } from "next/headers";
import Link from "next/link";
import { ArrowUpRight, ClipboardList, Globe, KeyRound, Newspaper, Plus, ShieldCheck, Users, Workflow } from "lucide-react";
import AvatarNewsletter from "@/components/AvatarNewsletter";
import BannerUsage from "@/components/BannerUsage";
import ButtonNewCampaign from "@/components/ButtonNewCampaign";
import ButtonPeriod from "@/components/ButtonPeriod";
import CardRecentCampaigns from "@/components/CardRecentCampaigns";
import CardUsage, { MeterUsage } from "@/components/CardUsage";
import ChartSends from "@/components/ChartSends";
import ChartSubscribers from "@/components/ChartSubscribers";
import CookieTimezone from "@/components/CookieTimezone";
import HeaderPage from "@/components/HeaderPage";
import ListLegend from "@/components/ListLegend";
import ListStats from "@/components/ListStats";
import NoticeOwnDomain from "@/components/NoticeOwnDomain";
import SkeletonCampaigns from "@/components/SkeletonCampaigns";
import { SkeletonSends, SkeletonStats, SkeletonSubscribers } from "@/components/SkeletonOverview";
import StateEmpty from "@/components/StateEmpty";
import { isPublishedOnWebOnly } from "@/components/TableCampaigns";
import { Button } from "@/components/ui/button";
import { scoped, scopedNewsletter } from "@/lib/account-scope";
import { requireAccount } from "@/lib/auth";
import { hasActiveSubscription } from "@/lib/account-state";
import { listNewsletterCampaigns } from "@/lib/campaign-queries";
import { LIMITS, getSharedDomain } from "@/lib/config";
import { formatNumber, formatSigned } from "@/lib/format";
import { ADD_NEWSLETTER_PATH } from "@/lib/newsletters";
import { getEmailStats, getSends, getSubscriberHistory } from "@/lib/overview-data";
import { buildSendBars, getBarUnit, getPeriodPoints, readPeriod } from "@/lib/overview-series";
import { getAccountPlan } from "@/lib/plans";
import { getSelectedNewsletter, openNewsletter } from "@/lib/selected-newsletter";
import { findAccountDomains } from "@/lib/sender";
import { getOwnDomainNudge, isOwnDomainNudgeShown } from "@/lib/sender-rules";
import { serialize } from "@/lib/serialize";
import { OWNER_ROLE, hasRole } from "@/lib/team-rules";
import { TIME_ZONE_COOKIE, resolveTimeZone, timeZoneLabel, toDateKey } from "@/lib/time-zone";
import { getUsage, hasWelcomeEmailsOn } from "@/lib/usage";
import { cn } from "@/lib/utils";
import Automation from "@/models/Automation";
import Form from "@/models/Form";

// Bento overview dashboard: greeting + audience & newsletters hero, 2x2 KPI bento grid, dual-bar sending volume chart,
// monthly quota / deliverability health meter, sender & API quick cards, subscriber trend, and searchable recent campaigns.
export default async function OverviewPage({ searchParams }) {
	const [{ user }, view, params, cookieStore] = await Promise.all([requireAccount(), getSelectedNewsletter(), searchParams, cookies()]);
	openNewsletter(view, params.newsletter, "/");
	const { account, selected, newsletters } = view;
	const isOwner = view.role === OWNER_ROLE;
	const usage = await getUsage(account);
	const timeZone = resolveTimeZone(cookieStore.get(TIME_ZONE_COOKIE)?.value);
	const now = new Date();
	const todayKey = toDateKey(now, timeZone);
	const period = readPeriod(params, todayKey);
	const points = getPeriodPoints(period, { timeZone, now });
	const fades = "transition-opacity duration-200 group-has-[[data-pending]]/overview:opacity-60";
	const selectedId = selected?._id.toString();
	const accountId = account._id;
	const hasPlan = isOwner && hasActiveSubscription(account);
	const isWelcomePaused = usage.welcomeEmailsPaused && (await hasWelcomeEmailsOn(accountId));
	const domainNudge =
		selected && hasPlan
			? getOwnDomainNudge({ fromEmail: selected.fromEmail, domains: await findAccountDomains(accountId), sharedDomain: getSharedDomain() })
			: null;
	const greetingName = user?.name?.trim() || selected?.name || "there";

	return (
		<div className="group/overview">
			<Suspense fallback={null}>
				<CookieTimezone />
			</Suspense>
			{hasPlan && <BannerUsage usage={usage} isWelcomePaused={isWelcomePaused} />}
			<HeaderPage
				title={`Hi, ${greetingName}`}
				subtitle="Your email workspace at a glance—write campaigns, check deliverability, and grow subscribers."
			>
				{selected && <ButtonPeriod period={period} todayKey={todayKey} />}
			</HeaderPage>

			<div className="flex flex-col gap-5">
				{isOwnDomainNudgeShown(domainNudge, selected) && (
					<NoticeOwnDomain
						variant="card"
						nudge={domainNudge}
						newsletter={{ _id: selectedId, name: selected.name }}
						stagger={1}
					/>
				)}

				{selected ? (
					<>
						<div className={cn("grid gap-5 xl:grid-cols-12", fades)}>
							<section style={{ "--stagger": 1 }} className="animate-enter xl:col-span-4">
								<Suspense
									key={`hero-${selectedId}`}
									fallback={
										<div className="h-full min-h-72 rounded-3xl bg-card p-6 shadow-border" />
									}
								>
									<HeroAudienceCard
										account={account}
										accountId={accountId}
										selected={selected}
										newsletters={newsletters}
										timeZone={timeZone}
										period={period}
										points={points}
									/>
								</Suspense>
							</section>

							<section aria-label={period.label} style={{ "--stagger": 2 }} className="animate-enter xl:col-span-4">
								<Suspense key={`stats-${selectedId}`} fallback={<SkeletonStats />}>
									<StatsEmail accountId={accountId} newsletterId={selected._id} timeZone={timeZone} period={period} />
								</Suspense>
							</section>

							<section aria-label="Sending volume" style={{ "--stagger": 3 }} className="animate-enter xl:col-span-4">
								<Suspense key={`sends-${selectedId}`} fallback={<SkeletonSends />}>
									<CardSends accountId={accountId} newsletterId={selected._id} timeZone={timeZone} period={period} points={points} />
								</Suspense>
							</section>
						</div>

						<div className="grid gap-5 xl:grid-cols-12">
							<div className="flex flex-col gap-5 xl:col-span-4">
								<section style={{ "--stagger": 4 }} className="animate-enter">
									{hasPlan && usage.emailsLimit !== null ? (
										<div className="flex flex-col gap-3">
											<CardUsage usage={usage} isShared={view.ownCount > 1} />
											<Link
												href="/billing"
												className="inline-flex items-center justify-end gap-1 px-1 text-xs font-medium text-muted-foreground hover:text-foreground"
											>
												{getAccountPlan(account)?.name ?? "Your"} plan billing
												<ArrowUpRight className="size-3.5" />
											</Link>
										</div>
									) : (
										<Suspense fallback={<div className="h-28 rounded-3xl bg-card shadow-border" />}>
											<DeliverabilityHealthCard
												accountId={accountId}
												newsletterId={selected._id}
												timeZone={timeZone}
												period={period}
												emailsSent={usage.emailsSent}
											/>
										</Suspense>
									)}
								</section>

								<section style={{ "--stagger": 5 }} className="animate-enter">
									<SenderQuickCards selected={selected} isOwner={isOwner} />
								</section>

								{hasRole(view.role, "admin") && (
									<section style={{ "--stagger": 6 }} className="animate-enter">
										<Suspense fallback={<div className="h-36 rounded-3xl bg-card shadow-border" />}>
											<WorkspaceWorkflowsCard account={account} newsletterId={selected._id} />
										</Suspense>
									</section>
								)}
							</div>

							<div className="flex flex-col gap-5 xl:col-span-8">
								<section style={{ "--stagger": 4 }} className={cn("animate-enter", fades)}>
									<Suspense key={`subscribers-${selectedId}`} fallback={<SkeletonSubscribers />}>
										<CardSubscribers accountId={accountId} newsletterId={selected._id} timeZone={timeZone} period={period} points={points} />
									</Suspense>
								</section>

								<section style={{ "--stagger": 5 }} className="animate-enter">
									<Suspense key={`campaigns-${selectedId}`} fallback={<SkeletonCampaigns rows={5} />}>
										<RecentCampaignsSection account={account} newsletter={selected} />
									</Suspense>
								</section>
							</div>
						</div>
					</>
				) : (
					<StateEmpty icon={Newspaper} title="No newsletters yet">
						<Button asChild variant="outline" size="sm">
							<Link href={ADD_NEWSLETTER_PATH}>
								<Plus data-icon="inline-start" />
								Add a newsletter
							</Link>
						</Button>
					</StateEmpty>
				)}
			</div>
		</div>
	);
}

async function HeroAudienceCard({ account, accountId, selected, newsletters, timeZone, period, points }) {
	const [history, campaigns] = await Promise.all([
		getSubscriberHistory({ accountId, newsletterId: selected._id, timeZone, points }),
		listNewsletterCampaigns(account, selected._id, 20),
	]);
	const selectedId = String(selected._id);
	const copyOptions = campaigns.slice(0, 8).map((campaign) => ({
		id: campaign._id.toString(),
		subject: campaign.subject,
		status: campaign.status,
		label: isPublishedOnWebOnly(campaign) ? "Published" : null,
		at: (campaign.status === "scheduled" ? campaign.scheduledAt : campaign.sentAt || campaign.startedAt || campaign.updatedAt)?.toISOString() ?? null,
	}));

	return (
		<div className="flex h-full flex-col justify-between gap-5 rounded-3xl bg-card p-6 shadow-border animate-fade-in">
			<div>
				<div className="flex items-center justify-between gap-2">
					<span className="text-sm font-medium text-muted-foreground">Active Subscribers</span>
					<span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-foreground">
						<AvatarNewsletter newsletter={selected} size={16} />
						<span className="max-w-28 truncate">{selected.name}</span>
					</span>
				</div>
				<div className="mt-2.5 flex flex-wrap items-baseline gap-2.5">
					<span className="font-heading text-4xl font-bold tracking-tight tabular-nums">{formatNumber(history.total)}</span>
					<span
						className={cn(
							"inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums",
							history.growth > 0
								? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400"
								: history.growth < 0
									? "bg-red-500/12 text-red-600 dark:text-red-400"
									: "bg-secondary text-muted-foreground"
						)}
					>
						{formatSigned(history.growth)} in {period.span}
					</span>
				</div>
				<div className="mt-5 grid grid-cols-2 gap-2.5">
					<ButtonNewCampaign newsletterId={selectedId} campaigns={copyOptions} label="New campaign" />
					<Button asChild variant="outline">
						<Link href="/contacts">
							<Users data-icon="inline-start" />
							Contacts
						</Link>
					</Button>
				</div>
			</div>

			<div className="flex flex-col gap-2.5 border-t border-border/60 pt-4">
				<div className="flex items-center justify-between text-xs">
					<span className="font-semibold text-foreground">
						Newsletters <span className="font-normal text-muted-foreground">· Total {newsletters.length}</span>
					</span>
					<Link href="/newsletters" className="text-muted-foreground transition-colors hover:text-foreground">
						Manage
					</Link>
				</div>
				<div className="grid grid-cols-3 gap-2">
					{newsletters.slice(0, 3).map((item) => {
						const id = String(item._id);
						const active = id === selectedId;
						return (
							<Link
								key={id}
								href={`/?newsletter=${id}`}
								className={cn(
									"flex flex-col gap-1.5 rounded-2xl border p-2.5 transition-colors duration-150",
									active
										? "border-brand/40 bg-brand/[0.06]"
										: "border-border/70 bg-secondary/60 hover:bg-secondary"
								)}
							>
								<div className="flex items-center gap-1.5">
									<AvatarNewsletter newsletter={item} size={18} />
									<span className="truncate text-xs font-semibold text-foreground">{item.name}</span>
								</div>
								<span className="truncate text-[11px] text-muted-foreground">{item.fromEmail}</span>
								<span className={cn("text-[11px] font-medium", active ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground")}>
									{active ? "Selected" : "Switch"}
								</span>
							</Link>
						);
					})}
				</div>
			</div>
		</div>
	);
}

async function StatsEmail({ accountId, newsletterId, timeZone, period }) {
	const stats = await getEmailStats({ accountId, newsletterId, timeZone, days: period.days, from: period.from, to: period.to });
	return (
		<div className="h-full animate-fade-in">
			<ListStats current={stats.current} previous={stats.previous} span={period.span} />
		</div>
	);
}

async function DeliverabilityHealthCard({ accountId, newsletterId, timeZone, period, emailsSent }) {
	const stats = await getEmailStats({ accountId, newsletterId, timeZone, days: period.days, from: period.from, to: period.to });
	const sent = stats.current.sent || 0;
	const bouncePct = sent > 0 ? (stats.current.bounced / sent) * 100 : 0;
	const limitPct = LIMITS.pause.bounceRate * 100;
	return (
		<MeterUsage
			label="Deliverability Health"
			used={bouncePct}
			limit={limitPct}
			detail={`${formatNumber(emailsSent)} sent this month`}
			valueText={`${bouncePct.toFixed(2)}% bounce · max ${limitPct.toFixed(1)}%`}
		/>
	);
}

function SenderQuickCards({ selected, isOwner }) {
	return (
		<div className="flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-border">
			<div className="flex items-center justify-between gap-2">
				<div className="flex items-center gap-2">
					<span className="grid size-8 place-items-center rounded-xl bg-secondary text-foreground">
						<Globe className="size-4" aria-hidden="true" />
					</span>
					<h2 className="font-heading text-sm font-semibold">Sending & API</h2>
				</div>
				{isOwner && (
					<Button asChild variant="outline" size="sm">
						<Link href="/domains">
							<Plus data-icon="inline-start" />
							Domains
						</Link>
					</Button>
				)}
			</div>
			<div className="grid grid-cols-2 gap-3">
				<Link
					href="/newsletters/sender"
					className="group relative flex min-h-32 flex-col justify-between overflow-hidden rounded-2xl bg-zinc-950 p-4 text-white transition-transform duration-150 hover:-translate-y-0.5"
				>
					<div className="flex items-center justify-between gap-1">
						<span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium">
							<span className="size-1.5 rounded-full bg-emerald-400" />
							Sender
						</span>
						<ShieldCheck className="size-4 text-white/70" aria-hidden="true" />
					</div>
					<div className="flex flex-col gap-0.5">
						<span className="text-[11px] text-white/65">From address</span>
						<span className="truncate text-xs font-semibold">{selected.fromEmail}</span>
					</div>
				</Link>

				<Link
					href={isOwner ? "/api-keys" : "/campaigns"}
					className="group relative flex min-h-32 flex-col justify-between overflow-hidden rounded-2xl bg-coral-gradient p-4 text-white transition-transform duration-150 hover:-translate-y-0.5"
				>
					<div className="flex items-center justify-between gap-1">
						<span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-medium">
							{isOwner ? "API & MCP" : "Campaigns"}
						</span>
						<KeyRound className="size-4 text-white/80" aria-hidden="true" />
					</div>
					<div className="flex flex-col gap-0.5">
						<span className="text-[11px] text-white/80">{isOwner ? "Automation ready" : "Issue editor"}</span>
						<span className="truncate text-xs font-semibold">{isOwner ? "Manage keys →" : "Open campaigns →"}</span>
					</div>
				</Link>
			</div>
		</div>
	);
}

async function WorkspaceWorkflowsCard({ account, newsletterId }) {
	const [automations, forms] = await Promise.all([
		Automation.find(scopedNewsletter(account, { deletedAt: null, newsletterId }))
			.select({ status: 1 })
			.lean(),
		Form.find(scoped(account, { deletedAt: null, newsletterId }))
			.select({ enabled: 1, stats: 1 })
			.lean(),
	]);
	const activeFlows = automations.filter((item) => item.status === "on").length;
	const unreadSubmissions = forms.reduce((sum, item) => sum + (item.stats?.unread ?? 0), 0);

	return (
		<div className="flex flex-col gap-3 rounded-3xl bg-card p-5 shadow-border">
			<div className="flex items-center justify-between gap-2">
				<h2 className="font-heading text-sm font-semibold">Automations &amp; Forms</h2>
				<span className="text-xs text-muted-foreground">Quick access</span>
			</div>
			<div className="grid grid-cols-2 gap-3">
				<Link
					href="/automations"
					className="group flex flex-col justify-between gap-3 rounded-2xl border border-border/70 bg-secondary/50 p-3.5 transition-colors hover:bg-secondary"
				>
					<div className="flex items-center justify-between">
						<Workflow className="size-4 text-brand" aria-hidden="true" />
						<span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums shadow-2xs">
							{formatNumber(activeFlows)} active
						</span>
					</div>
					<div>
						<p className="text-xs font-semibold text-foreground">Automations</p>
						<p className="text-[11px] text-muted-foreground tabular-nums">Drip sequences · {formatNumber(automations.length)}</p>
					</div>
				</Link>

				<Link
					href="/forms"
					className="group flex flex-col justify-between gap-3 rounded-2xl border border-border/70 bg-secondary/50 p-3.5 transition-colors hover:bg-secondary"
				>
					<div className="flex items-center justify-between">
						<ClipboardList className="size-4 text-brand" aria-hidden="true" />
						<span
							className={cn(
								"rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums",
								unreadSubmissions > 0 ? "bg-brand/15 text-brand" : "bg-card text-muted-foreground shadow-2xs"
							)}
						>
							{unreadSubmissions > 0 ? `${formatNumber(unreadSubmissions)} new` : `${formatNumber(forms.length)} active`}
						</span>
					</div>
					<div>
						<p className="text-xs font-semibold text-foreground">Website Forms</p>
						<p className="text-[11px] text-muted-foreground tabular-nums">Signups &amp; leads · {formatNumber(forms.length)}</p>
					</div>
				</Link>
			</div>
		</div>
	);
}

async function CardSubscribers({ accountId, newsletterId, timeZone, period, points }) {
	const history = await getSubscriberHistory({ accountId, newsletterId, timeZone, points });

	return (
		<div className="flex flex-col gap-5 rounded-3xl bg-card p-5 shadow-border animate-fade-in sm:p-6">
			<div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
				<div className="flex flex-col gap-1">
					<h2 className="font-heading text-base font-semibold tracking-tight">Subscriber Growth</h2>
					<p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
						<span className="font-heading text-2xl font-bold tracking-tight tabular-nums">{formatNumber(history.total)}</span>
						<span className={cn("text-xs font-medium tabular-nums", growthTone(history.growth))}>
							{formatSigned(history.growth)} in {period.span}
						</span>
					</p>
				</div>
				<ListLegend
					items={[
						{ swatch: "line", label: period.label, value: formatSigned(history.growth) },
						{ swatch: "dashed", label: `Previous ${period.span}`, value: formatSigned(history.previousGrowth) },
					]}
				/>
			</div>
			<ChartSubscribers current={history.current} previous={history.previous} />
		</div>
	);
}

async function CardSends({ accountId, newsletterId, timeZone, period, points }) {
	const counts = await getSends({ accountId, newsletterId, timeZone, points });
	const unit = getBarUnit(points);
	const sent = counts.current.reduce((total, count) => total + count, 0);
	const previousSent = counts.previous.reduce((total, count) => total + count, 0);

	return (
		<div className="flex h-full flex-col justify-between gap-5 rounded-3xl bg-card p-5 shadow-border animate-fade-in sm:p-6">
			<div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
				<div className="flex flex-col gap-0.5">
					<h2 className="font-heading text-base font-semibold tracking-tight">Sending Volume</h2>
					<p className="text-xs text-muted-foreground">
						Emails sent per {unit} ({timeZoneLabel(timeZone)})
					</p>
				</div>
				<ListLegend
					items={[
						{ swatch: "bar", label: "Current" },
						{ swatch: "ghost", label: "Previous" },
					]}
				/>
			</div>
			<p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
				<span className="font-heading text-2xl font-bold tracking-tight tabular-nums">{formatNumber(sent)}</span>
				<span className="text-xs text-muted-foreground tabular-nums">
					vs {formatNumber(previousSent)} previous {period.span}
				</span>
			</p>
			<ChartSends bars={buildSendBars(points, counts)} unit={unit} isLive={!period.from} />
		</div>
	);
}

async function RecentCampaignsSection({ account, newsletter }) {
	const campaigns = await listNewsletterCampaigns(account, newsletter._id, 12);
	const rows = campaigns.map((campaign) => ({
		id: campaign._id.toString(),
		subject: campaign.subject,
		status: campaign.status,
		isWebOnly: isPublishedOnWebOnly(campaign),
		thumbnailUrl: campaign.thumbnailUrl ?? null,
		archiveSlug: campaign.archiveSlug ?? null,
		web: serialize(campaign.web ?? null),
		stats: serialize(campaign.stats ?? {}),
		scheduledAt: campaign.scheduledAt?.toISOString() ?? null,
		sentAt: campaign.sentAt?.toISOString() ?? null,
		startedAt: campaign.startedAt?.toISOString() ?? null,
		updatedAt: campaign.updatedAt?.toISOString() ?? null,
	}));
	const plainNewsletter = serialize({
		_id: newsletter._id,
		name: newsletter.name,
		imageUrl: newsletter.imageUrl ?? null,
		theme: newsletter.theme ?? null,
	});

	return (
		<div className="animate-fade-in">
			<CardRecentCampaigns campaigns={rows} newsletter={plainNewsletter} />
		</div>
	);
}

function growthTone(value) {
	if (value > 0) return "text-emerald-600 dark:text-emerald-400";
	if (value < 0) return "text-red-600 dark:text-red-400";
	return "text-muted-foreground";
}
