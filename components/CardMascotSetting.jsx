"use client";

import Image from "next/image";
import CardSettings, { RowSettings } from "@/components/CardSettings";
import { useMascotEnabled } from "@/components/Mascot";
import { Switch } from "@/components/ui/switch";
import { MASCOT_ENABLED, getMascotVariant, setMascotEnabled } from "@/lib/mascot";

// User toggle on /account to show or hide the MailMonk 3D clay mascot across the app.
// Stored in localStorage so the mascot adds zero database fields and is trivial to remove.
export default function CardMascotSetting({ stagger = 2 }) {
	const enabled = useMascotEnabled();
	if (!MASCOT_ENABLED) return null;

	const preview = getMascotVariant(enabled ? "welcome" : "zen");

	return (
		<CardSettings title="Mascot" stagger={stagger}>
			<RowSettings label="Show MailMonk mascot" hint="Appears in empty states, sign-in, onboarding, and send celebrations.">
				<div className="flex items-center justify-between gap-3 sm:justify-end">
					<span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-white p-0.5 shadow-border ring-1 ring-black/5">
						<Image
							src={preview.src}
							alt=""
							width={40}
							height={40}
							unoptimized
							aria-hidden="true"
							className={enabled ? "size-full object-contain" : "size-full object-contain opacity-45 grayscale"}
						/>
					</span>
					<Switch
						checked={enabled}
						onCheckedChange={(checked) => setMascotEnabled(Boolean(checked))}
						aria-label="Show MailMonk mascot"
					/>
				</div>
			</RowSettings>
		</CardSettings>
	);
}
