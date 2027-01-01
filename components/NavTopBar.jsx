"use client";

import LogoWordmark from "@/components/LogoWordmark";

// Floating header: brand + newsletter pill on the left, notifications + user pill on the right.
export default function NavTopBar({ switcher, notifications, userMenu }) {
	return (
		<header className="sticky top-(--plan-bar-height) z-30 hidden h-[4.5rem] border-b border-border/50 bg-background md:block">
			<div className="mx-auto flex h-full w-full max-w-[90rem] items-center justify-between gap-4 px-5 lg:px-7">
				<div className="flex min-w-0 items-center gap-3">
					<LogoWordmark href="/" className="shrink-0 rounded-full pr-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/30" />
					<span aria-hidden="true" className="hidden h-5 w-px bg-border/80 xl:block" />
					<div className="min-w-0 max-w-52">{switcher}</div>
				</div>

				<div className="flex shrink-0 items-center gap-2">
					{notifications}
					{userMenu}
				</div>
			</div>
		</header>
	);
}
