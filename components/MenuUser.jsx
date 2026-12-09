"use client";

import { useTransition } from "react";
import Link from "next/link";
import { ChevronDown, ChevronsUpDown, CircleHelp, Code2, CreditCard, LogOut, Moon, Sun, UserRound } from "lucide-react";
import { signOut } from "@/app/signin/actions";
import AvatarUser from "@/components/AvatarUser";
import { RadioGroupTheme } from "@/components/ButtonThemeToggle";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuPortal,
	DropdownMenuSeparator,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { askToSignOut } from "@/lib/sign-out";
import { SOURCE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

// Account menu: pill variant in the floating top header (variant="pill"), or full-width row in mobile drawer.
export default function MenuUser({ name, email, image, gravatarHash, status, hasBilling, items = null, variant = "default" }) {
	const [isSigningOut, startSigningOut] = useTransition();
	const displayName = name?.trim() || email;
	const isPill = variant === "pill";

	function signOutAfterAsking() {
		if (askToSignOut()) startSigningOut(() => signOut());
	}

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				{isPill ? (
					<button
						type="button"
						className="flex h-10 max-w-56 items-center gap-2.5 rounded-full bg-card pr-3 pl-1.5 text-left shadow-border outline-none transition-colors duration-150 hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/30 data-[state=open]:bg-secondary"
					>
						<AvatarUser name={name} email={email} image={image} gravatarHash={gravatarHash} size={30} />
						<span className="hidden min-w-0 flex-1 flex-col xl:flex">
							<span className="truncate text-xs leading-4 font-semibold text-foreground">{displayName}</span>
							<span className="flex min-w-0 items-center gap-1 text-[11px] leading-3.5 text-muted-foreground">
								<span className={cn("size-1.5 shrink-0 rounded-full", TONES[status.tone])} />
								<span className="truncate">{email}</span>
							</span>
						</span>
						<ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
					</button>
				) : (
					<button
						type="button"
						className="flex w-full items-center gap-2.5 overflow-hidden rounded-xl p-1.5 text-left outline-none transition-colors duration-150 hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=open]:bg-muted"
					>
						<AvatarUser name={name} email={email} image={image} gravatarHash={gravatarHash} size={32} />
						<span className="flex min-w-0 flex-1 flex-col gap-0.5">
							<span className="truncate text-sm leading-5 font-medium">{displayName}</span>
							<span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
								<span className={cn("size-1.5 shrink-0 rounded-full", TONES[status.tone])} />
								<span className="truncate">{status.label}</span>
							</span>
						</span>
						<ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
					</button>
				)}
			</DropdownMenuTrigger>
			<DropdownMenuContent side={isPill ? "bottom" : "top"} align={isPill ? "end" : "start"} sideOffset={8} className="min-w-56 rounded-2xl p-1.5">
				<DropdownMenuLabel className="flex flex-col gap-0.5 px-2 py-1.5 font-normal">
					{name?.trim() && <span className="truncate text-sm font-medium text-foreground">{name}</span>}
					<span className="truncate text-xs text-muted-foreground">{email}</span>
					{status.hint && <span className="mt-1 text-xs text-pretty text-muted-foreground">{status.hint}</span>}
				</DropdownMenuLabel>
				<DropdownMenuSeparator />
				<DropdownMenuItem asChild>
					<Link href="/account">
						<UserRound />
						Account
					</Link>
				</DropdownMenuItem>
				{hasBilling && (
					<DropdownMenuItem asChild>
						<Link href="/billing">
							<CreditCard />
							Billing
						</Link>
					</DropdownMenuItem>
				)}
				{items}
				<DropdownMenuItem asChild>
					<a href="/help" target="_blank" rel="noopener">
						<CircleHelp />
						Help
					</a>
				</DropdownMenuItem>
				<DropdownMenuItem asChild>
					<a href={SOURCE_URL} target="_blank" rel="noopener">
						<Code2 />
						Source code
					</a>
				</DropdownMenuItem>
				<DropdownMenuSub>
					<DropdownMenuSubTrigger>
						<Sun className="dark:hidden" />
						<Moon className="hidden dark:block" />
						Theme
					</DropdownMenuSubTrigger>
					<DropdownMenuPortal>
						<DropdownMenuSubContent className="w-36">
							<RadioGroupTheme />
						</DropdownMenuSubContent>
					</DropdownMenuPortal>
				</DropdownMenuSub>
				<DropdownMenuSeparator />
				<DropdownMenuItem disabled={isSigningOut} onSelect={signOutAfterAsking}>
					<LogOut />
					Sign out
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

const TONES = {
	green: "bg-emerald-500",
	amber: "bg-amber-500",
	red: "bg-red-500",
	gray: "bg-muted-foreground/50",
};
