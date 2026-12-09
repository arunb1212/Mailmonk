import Link from "next/link";
import LogoFlight from "@/components/LogoFlight";
import LogoMailcheap from "@/components/LogoMailcheap";
import { APP_NAME } from "@/lib/config";
import { cn } from "@/lib/utils";

// canFly: hovering the wordmark flies its plane around a loop (LogoFlight), for the public site's header.
export default function LogoWordmark({ href, canFly, className, children }) {
	const Wordmark = href ? Link : "span";

	return (
		<Wordmark href={href} className={cn("flex items-center gap-2.5", canFly && "wordmark-flight", className)}>
			{canFly ? (
				<LogoFlight />
			) : (
				<span className="grid size-8.5 shrink-0 place-items-center rounded-full bg-white p-1 ring-2 ring-brand/85 shadow-xs">
					<LogoMailcheap className="size-full bg-transparent p-0" />
				</span>
			)}
			<span className="font-heading text-[17px] font-bold tracking-tight">{APP_NAME}</span>
			{children}
		</Wordmark>
	);
}
