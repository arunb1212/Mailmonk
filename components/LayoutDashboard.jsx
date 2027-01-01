import { Suspense } from "react";
import BannerBlocked from "@/components/BannerBlocked";
import BannerPlan from "@/components/BannerPlan";
import ButtonNotifications from "@/components/ButtonNotifications";
import MenuUser from "@/components/MenuUser";
import NavMobile from "@/components/NavMobile";
import NavNewsletter from "@/components/NavNewsletter";
import NavSideRail from "@/components/NavSideRail";
import NavTopBar from "@/components/NavTopBar";
import PanelGetStarted from "@/components/PanelGetStarted";
import PanelInboxCheck from "@/components/PanelInboxCheck";
import ProviderNotifications from "@/components/ProviderNotifications";
import ProviderPaywall from "@/components/ProviderPaywall";
import ProviderTeamRole from "@/components/ProviderTeamRole";
import SupportWidget from "@/components/SupportWidget";
import { Skeleton } from "@/components/ui/skeleton";
import { MenuItems, SiteAnalytics, SupportChat, WhatsNew } from "@/components/SiteExtensions";
import { getSendingStatus, hasActiveSubscription, isBlocked } from "@/lib/account-state";
import { runAction } from "@/lib/actions/run-action";
import { SUPPORT_EMAIL, isCloud } from "@/lib/config";
import { gravatarHash } from "@/lib/gravatar";
import { getRecommendedPlanId } from "@/lib/onboarding";
import { findPlansOnSale } from "@/lib/payment-provider";
import { PLANS } from "@/lib/plans";
import { getPricing } from "@/lib/pricing";
import { siteExtensions } from "@/lib/site-extensions";
import { OWNER_ROLE } from "@/lib/team-rules";

// account: the one the open newsletter belongs to; ownAccount: the user's, whose notifications the bell shows. role: the
// user's on the open newsletter. On a newsletter shared with them, what's the owner's to see or decide (the plan, a
// block, the setup panels, what's new) stays out.
export default async function LayoutDashboard({ user, account, ownAccount = account, role = OWNER_ROLE, isAdmin, children }) {
	const isTeam = role !== OWNER_ROLE;
	const hasPlan = isTeam || hasActiveSubscription(account);
	const [plans, notifications] = await Promise.all([
		hasPlan ? PLANS : findPlansOnSale(),
		runAction("list_notifications", { account: ownAccount, user, via: "dashboard" }).catch(() => null),
	]);
	const menuProps = {
		name: user.name,
		email: user.email,
		image: user.image,
		gravatarHash: gravatarHash(user.email),
		status: getSendingStatus(isTeam ? ownAccount : account),
		hasBilling: isCloud(),
		items: isCloud() && MenuItems ? <MenuItems /> : null,
	};

	return (
		<ProviderPaywall hasPlan={hasPlan} pricing={getPricing(getRecommendedPlanId(account, plans), plans)}>
			<ProviderTeamRole role={role}>
				<ProviderNotifications initial={notifications} supportChatPath={siteExtensions.supportChatPath}>
					{!isTeam && (isBlocked(account) ? <BannerBlocked account={account} /> : isCloud() && !hasPlan && <BannerPlan account={account} plans={plans} />)}
					<div className="flex min-h-[calc(100dvh-var(--plan-bar-height))] flex-col">
						<NavTopBar
							isAdmin={isAdmin}
							role={role}
							switcher={
								<Suspense fallback={<Skeleton className="h-10 w-44 rounded-full" />}>
									<NavNewsletter />
								</Suspense>
							}
							notifications={<ButtonNotifications variant="header" />}
							userMenu={<MenuUser {...menuProps} variant="pill" />}
						/>
						<NavMobile
							isAdmin={isAdmin}
							role={role}
							switcher={
								<Suspense fallback={<Skeleton className="h-9 w-32 rounded-full" />}>
									<NavNewsletter isCompact />
								</Suspense>
							}
							notifications={<ButtonNotifications variant="header" />}
							footer={<MenuUser {...menuProps} />}
						/>
						<div className="mx-auto flex w-full max-w-[90rem] flex-1 gap-5 px-4 pt-4 pb-10 has-[[data-campaign-steps]]:max-w-none has-[[data-campaign-steps]]:px-0 has-[[data-campaign-steps]]:py-0 has-[[data-automation-canvas]]:max-w-none has-[[data-automation-canvas]]:px-0 has-[[data-automation-canvas]]:py-0 md:px-6 lg:px-7">
							<NavSideRail isAdmin={isAdmin} role={role} />
							<main className="min-w-0 flex-1">
								<div className="mx-auto w-full max-w-[82rem] has-[[data-campaign-steps]]:max-w-none has-[[data-automation-canvas]]:max-w-none">{children}</div>
							</main>
						</div>
					</div>
				</ProviderNotifications>
			</ProviderTeamRole>
			{!isTeam && (
				<>
					<Suspense fallback={null}>
						<PanelGetStarted account={account} />
					</Suspense>
					<Suspense fallback={null}>
						<PanelInboxCheck account={account} />
					</Suspense>
					{WhatsNew && (
						<Suspense fallback={null}>
							<WhatsNew account={account} />
						</Suspense>
					)}
				</>
			)}
			{SupportChat ? (
				<Suspense fallback={null}>
					<SupportChat user={user} account={ownAccount} />
				</Suspense>
			) : (
				<SupportWidget
					supportEmail={process.env.SUPPORT_EMAIL || SUPPORT_EMAIL}
					chatUrl={process.env.SUPPORT_CHAT_URL || null}
				/>
			)}
			{SiteAnalytics && <SiteAnalytics />}
		</ProviderPaywall>
	);
}
