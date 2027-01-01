"use client";

import { useSyncExternalStore } from "react";
import Image from "next/image";
import { MASCOT_ENABLED, getMascotVariant, readMascotEnabled, subscribeMascotEnabled } from "@/lib/mascot";
import { cn } from "@/lib/utils";

const SIZES = {
	xs: { px: 44, cls: "size-11 rounded-xl p-0.5" },
	sm: { px: 72, cls: "size-18 rounded-2xl p-1" },
	md: { px: 112, cls: "size-28 rounded-3xl p-1.5" },
	lg: { px: 148, cls: "size-36 rounded-3xl p-2" },
};

function getServerSnapshot() {
	return MASCOT_ENABLED;
}

export function useMascotEnabled() {
	return useSyncExternalStore(subscribeMascotEnabled, readMascotEnabled, getServerSnapshot);
}

// Isolated 3D clay MailMonk mascot. Respects both the MASCOT_ENABLED kill switch and the user's
// /account toggle, rendering `fallback` seamlessly when disabled.
export default function Mascot({ variant = "zen", size = "md", animate = true, fallback = null, decorative = true, className }) {
	const enabled = useMascotEnabled();
	if (!MASCOT_ENABLED || !enabled) return fallback;

	const asset = getMascotVariant(variant);
	const dims = SIZES[size] ?? SIZES.md;

	return (
		<span
			aria-hidden={decorative || undefined}
			className={cn(
				"inline-grid shrink-0 place-items-center overflow-hidden bg-white shadow-border ring-1 ring-black/5 dark:ring-white/15",
				dims.cls,
				animate && "motion-safe:animate-[mascot-float_4.5s_ease-in-out_infinite]",
				className
			)}
		>
			<Image
				src={asset.src}
				alt={decorative ? "" : asset.label}
				width={dims.px}
				height={dims.px}
				unoptimized
				className="size-full rounded-[inherit] object-contain"
			/>
		</span>
	);
}
