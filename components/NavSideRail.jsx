"use client";

import { Suspense, lazy, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleHelp, Moon, Search, Sun, UserRound } from "lucide-react";
import { useTheme } from "next-themes";
import { getDashboardNavItems, isNavItemActive } from "@/components/NavLinks";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { loadSearchIndex } from "@/lib/search-client";
import { OWNER_ROLE } from "@/lib/team-rules";
import { cn } from "@/lib/utils";

const DialogSearch = lazy(() => import("@/components/DialogSearch"));

// Detached vertical floating rail on wide screens: quick theme toggle, icon navigation dock, and search/help/account shortcuts.
// Hidden inside the distraction-free campaign editor ([data-campaign-steps]) and automation canvas ([data-automation-canvas]).
export default function NavSideRail({ isAdmin, role = OWNER_ROLE }) {
	const pathname = usePathname();
	const { resolvedTheme, setTheme } = useTheme();
	const items = getDashboardNavItems({ isAdmin, role });
	const [isSearchOpen, setIsSearchOpen] = useState(false);
	const [hasOpenedSearch, setHasOpenedSearch] = useState(false);

	function openSearch() {
		setHasOpenedSearch(true);
		setIsSearchOpen(true);
	}

	function preloadSearch() {
		import("@/components/DialogSearch");
		loadSearchIndex().catch(() => {});
	}

	return (
		<aside
			aria-label="Quick navigation"
			data-side-rail=""
			className="sticky top-[calc(var(--plan-bar-height)+5.5rem)] hidden shrink-0 flex-col items-center gap-3 self-start pt-1 md:flex"
		>
			<div className="flex flex-col items-center gap-1 rounded-full bg-card p-1.5 shadow-border">
				<Tooltip>
					<TooltipTrigger asChild>
						<button
							type="button"
							aria-label="Light theme"
							onClick={() => setTheme("light")}
							className={cn(
								"grid size-8 place-items-center rounded-full transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/30",
								resolvedTheme !== "dark" ? "bg-secondary text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"
							)}
						>
							<Sun className="size-4" />
						</button>
					</TooltipTrigger>
					<TooltipContent side="right">Light mode</TooltipContent>
				</Tooltip>
				<Tooltip>
					<TooltipTrigger asChild>
						<button
							type="button"
							aria-label="Dark theme"
							onClick={() => setTheme("dark")}
							className={cn(
								"grid size-8 place-items-center rounded-full transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/30",
								resolvedTheme === "dark" ? "bg-secondary text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"
							)}
						>
							<Moon className="size-4" />
						</button>
					</TooltipTrigger>
					<TooltipContent side="right">Dark mode</TooltipContent>
				</Tooltip>
			</div>

			<nav aria-label="Shortcuts" className="flex flex-col items-center gap-1.5 rounded-full bg-card p-1.5 shadow-border">
				{items.map(({ href, label, icon: Icon }) => {
					const active = isNavItemActive(pathname, href);
					return (
						<Tooltip key={href}>
							<TooltipTrigger asChild>
								<Link
									href={href}
									aria-label={label}
									aria-current={active ? "page" : undefined}
									className={cn(
										"grid size-9 place-items-center rounded-full transition-[color,background-color,box-shadow] duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/30",
										active
											? "bg-primary text-primary-foreground shadow-xs"
											: "text-muted-foreground hover:bg-secondary hover:text-foreground"
									)}
								>
									<Icon className="size-4" />
								</Link>
							</TooltipTrigger>
							<TooltipContent side="right">{label}</TooltipContent>
						</Tooltip>
					);
				})}
			</nav>

			<div className="flex flex-col items-center gap-1.5 rounded-full bg-card p-1.5 shadow-border">
				<Tooltip>
					<TooltipTrigger asChild>
						<button
							type="button"
							onClick={openSearch}
							onPointerEnter={preloadSearch}
							aria-label="Search docs and help"
							className="grid size-9 place-items-center rounded-full text-muted-foreground transition-colors duration-150 outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30"
						>
							<Search className="size-4" aria-hidden="true" />
						</button>
					</TooltipTrigger>
					<TooltipContent side="right">Search</TooltipContent>
				</Tooltip>
				<Tooltip>
					<TooltipTrigger asChild>
						<a
							href="/help"
							target="_blank"
							rel="noopener"
							aria-label="Help center"
							className="grid size-9 place-items-center rounded-full text-muted-foreground transition-colors duration-150 outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30"
						>
							<CircleHelp className="size-4" />
						</a>
					</TooltipTrigger>
					<TooltipContent side="right">Help</TooltipContent>
				</Tooltip>
				<Tooltip>
					<TooltipTrigger asChild>
						<Link
							href="/account"
							aria-label="Account"
							className={cn(
								"grid size-9 place-items-center rounded-full transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/30",
								pathname.startsWith("/account")
									? "bg-primary text-primary-foreground shadow-xs"
									: "text-muted-foreground hover:bg-secondary hover:text-foreground"
							)}
						>
							<UserRound className="size-4" />
						</Link>
					</TooltipTrigger>
					<TooltipContent side="right">Account</TooltipContent>
				</Tooltip>
			</div>
			{hasOpenedSearch && (
				<Suspense fallback={null}>
					<DialogSearch open={isSearchOpen} onOpenChange={setIsSearchOpen} />
				</Suspense>
			)}
		</aside>
	);
}
