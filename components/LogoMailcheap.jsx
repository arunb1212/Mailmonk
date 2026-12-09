import Image from "next/image";
import { cn } from "@/lib/utils";

// Exported for existing OG / brand helpers.
export const LOGO_VIEWBOX = "11 9 45 45";
export const LOGO_FACETS = { upper: "M13 31 52 14 31 37Z", lower: "M31 37 52 14 41.5 50Z" };
export const LOGO_SHADE = 0.35;

export default function LogoMailcheap({ className }) {
	return (
		<Image
			src="/logo.png"
			alt=""
			width={64}
			height={64}
			unoptimized
			aria-hidden="true"
			className={cn("size-6 shrink-0 rounded-full bg-white object-contain p-0.5", className)}
		/>
	);
}
