import { redirect } from "next/navigation";
import { Ban, CreditCard } from "lucide-react";
import { choosePlan, openBillingPortal } from "@/app/(account)/billing/actions";
import CardCancelAndRefund from "@/components/CardCancelAndRefund";
import CardCredits from "@/components/CardCredits";
import CardSubscription from "@/components/CardSubscription";
import CardUsage from "@/components/CardUsage";
import HeaderPage from "@/components/HeaderPage";
import ListPricing from "@/components/ListPricing";
import NoticeWelcomePaused from "@/components/NoticeWelcomePaused";
import StateEmpty from "@/components/StateEmpty";
import { Button } from "@/components/ui/button";
import { getBlockedMessage, getWelcomePauseNotice, hasActiveSubscription, isBlocked } from "@/lib/account-state";
import { requireAccount } from "@/lib/auth";
import { isCloud } from "@/lib/config";
import { getCreditSummary } from "@/lib/credits";
import { listUserRefundRequests } from "@/lib/refunds";
import { serialize } from "@/lib/serialize";
import { getRecommendedPlanId } from "@/lib/onboarding";
import { isOnFreePlan, readInterval } from "@/lib/plans";
import { findPlansOnSale, hasBillingCustomer } from "@/lib/payment-provider";
import { getUsage, hasWelcomeEmailsOn } from "@/lib/usage";
import { cn } from "@/lib/utils";

export const metadata = { title: "Billing" };

// The plans as the pricing page shows them: without an active plan, starting on the one the account's list fits; with
// one, on the account's plan, marked. A free plan subscribes through Checkout like no plan; a paid plan's changes are
// confirmed on Stripe. A blocked account picks or changes none until it's unblocked (change_plan refuses it), and keeps
// the portal for its card, invoices and canceling.
export default async function BillingPage({ searchParams }) {
	const { account } = await requireAccount();
	const [creditSummary, refundRequests] = await Promise.all([
		getCreditSummary(account._id),
		listUserRefundRequests(account._id),
	]);
	const serializedRefunds = serialize(refundRequests);
	if (!isCloud()) return <PageBillingOff account={account} creditSummary={creditSummary} refundRequests={serializedRefunds} />;
	const params = await searchParams;
	const isActive = hasActiveSubscription(account);
	if (isActive && params.checkout === "pending") redirect("/");
	const interval = readInterval(params.interval ?? account.interval);
	const notice = getNotice({ account, isActive, ...params });
	const isAccountBlocked = isBlocked(account);

	if (!isActive && isAccountBlocked) return <PageBillingBlocked account={account} notice={notice} creditSummary={creditSummary} refundRequests={serializedRefunds} />;
	if (!isActive) {
		return (
			<div className="relative isolate flex flex-col gap-8">
				{params.checkout === "pending" && <meta httpEquiv="refresh" content="3" />}
				<div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-24 -z-10 h-[30rem] bg-dots" />
				<div className="mx-auto flex max-w-2xl flex-col items-center text-center animate-enter">
					{/* <span className="mb-3 inline-flex items-center gap-2 rounded-full bg-card px-3.5 py-1 text-xs font-medium text-foreground shadow-border">
						<span className="size-2 rounded-full bg-brand" aria-hidden="true" />
						MailMonk Cloud plans
					</span> */}
					<h1 className="font-heading text-3xl font-bold tracking-tight text-balance sm:text-4xl">Simple pricing for MailMonk</h1>
					<p className="mt-3 text-muted-foreground text-balance">
						Every plan includes campaigns, starter templates, automations, custom forms, REST API, and MCP. Pick the send volume that fits your list.
					</p>
				</div>
				{notice && <TextNotice {...notice} className="mx-auto max-w-xl text-center" />}
				<CardCredits summary={creditSummary} />
				<CardCancelAndRefund account={serialize(account)} availableCredits={creditSummary.availableCredits} currency={creditSummary.currency} requests={serializedRefunds} />
				<ListPricing initialPlanId={getRecommendedPlanId(account, await findPlansOnSale())} initialPeriod={interval} />
			</div>
		);
	}

	const usage = await getUsage(account);
	const isWelcomePaused = usage.welcomeEmailsPaused && (await hasWelcomeEmailsOn(account._id));
	const isFree = isOnFreePlan(account);
	const current = isFree ? { plan: account.comp.plan } : { plan: account.plan, interval: readInterval(account.interval) };
	return (
		<>
			<HeaderPage title="Billing">{hasBillingCustomer(account) && <ButtonBillingPortal />}</HeaderPage>
			{notice && <TextNotice {...notice} className="mb-6" />}
			<div className="flex flex-col gap-8">
				<CardCredits summary={creditSummary} />
				<CardCancelAndRefund account={serialize(account)} availableCredits={creditSummary.availableCredits} currency={creditSummary.currency} requests={serializedRefunds} />
				<CardSubscription account={account} />
				<section style={{ "--stagger": 1 }} className="flex flex-col gap-3 animate-enter">
					<h2 className="text-sm font-medium text-muted-foreground">This month</h2>
					{isWelcomePaused && (
						<NoticeWelcomePaused {...getWelcomePauseNotice(usage)} hasUpgradeLink={false} className="rounded-xl px-4 py-3" />
					)}
					<CardUsage usage={usage} />
				</section>
				{!isAccountBlocked && (
					<section style={{ "--stagger": 2 }} className="flex flex-col gap-3 animate-enter">
						<div className="flex flex-col gap-1">
							<h2 className="text-sm font-medium text-muted-foreground">Change plan</h2>
							{isFree && <p className="text-sm text-pretty text-muted-foreground">A paid plan takes over from your free plan.</p>}
						</div>
						<ListPricing initialPlanId={current.plan} initialPeriod={interval} current={current} action={isFree ? undefined : choosePlan} />
					</section>
				)}
			</div>
		</>
	);
}

function PageBillingBlocked({ account, notice, creditSummary, refundRequests }) {
	return (
		<>
			<HeaderPage title="Billing">{hasBillingCustomer(account) && <ButtonBillingPortal />}</HeaderPage>
			{notice?.tone === "error" && <TextNotice {...notice} className="mb-6" />}
			<div className="flex flex-col gap-8">
				<CardCredits summary={creditSummary} />
				<CardCancelAndRefund account={serialize(account)} availableCredits={creditSummary.availableCredits} currency={creditSummary.currency} requests={refundRequests} />
				<StateEmpty icon={Ban} title="Pick a plan once your account is unblocked">
					<p className="max-w-sm text-sm text-pretty text-muted-foreground">{getBlockedMessage(account)}</p>
				</StateEmpty>
			</div>
		</>
	);
}

function ButtonBillingPortal() {
	return (
		<form action={openBillingPortal}>
			<Button type="submit" variant="outline">
				<CreditCard data-icon="inline-start" />
				Manage billing
			</Button>
		</form>
	);
}

function PageBillingOff({ account, creditSummary, refundRequests }) {
	return (
		<>
			<HeaderPage title="Billing" />
			<div className="flex flex-col gap-8">
				<CardCredits summary={creditSummary} />
				<CardCancelAndRefund account={serialize(account)} availableCredits={creditSummary.availableCredits} currency={creditSummary.currency} requests={refundRequests} />
				<StateEmpty icon={CreditCard} title="Subscriptions are off on this server">
					<p className="max-w-sm text-sm text-pretty text-muted-foreground">
						Manual prepaid credits above still track usage. Every feature is unlocked without monthly plan limits.
					</p>
				</StateEmpty>
			</div>
		</>
	);
}

function getNotice({ account, isActive, checkout, updated, error }) {
	if (error === "blocked") return { tone: "error", text: "Your account is blocked, so plans can't change until it's unblocked." };
	if (error === "stripe" || error === "billing") return { tone: "error", text: "Billing can't be reached right now. Try again in a minute." };
	if (error === "rate_limited") return { tone: "error", text: "You opened billing too many times in the last hour. Try again later." };
	if (updated === "1") return { tone: "info", text: "Your plan has been updated." };
	if (checkout === "pending") return { tone: "info", text: "Payment received. Your plan turns on in a few seconds." };
	if (!isActive && (account.subscriptionStatus || account.comp?.plan)) {
		return { tone: "info", text: "Your plan isn't active. Your newsletter, contacts and campaigns are kept: pick a plan to send again." };
	}
	return null;
}

function TextNotice({ tone, text, className }) {
	return (
		<p
			role={tone === "error" ? "alert" : "status"}
			className={cn(
				"rounded-xl px-4 py-3 text-sm text-pretty animate-enter",
				tone === "error" ? "bg-destructive/10 text-destructive" : "bg-muted text-foreground",
				className
			)}
		>
			{text}
		</p>
	);
}
