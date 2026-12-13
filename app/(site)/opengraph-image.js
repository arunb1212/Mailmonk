import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getAppHost } from "@/lib/config";

export const alt = "MailMonk — Simple email newsletters, automations & API";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const COLORS = {
	site: "#f4f4f6",
	card: "#ffffff",
	ink: "#141417",
	muted: "#71717a",
	coral: "#ff5a2c",
	border: "#e6e6eb",
};

export default async function Image() {
	const [geistRegular, geistSemiBold, logoPng] = await Promise.all([
		readFile(join(process.cwd(), "assets/fonts/Geist-Regular.ttf")),
		readFile(join(process.cwd(), "assets/fonts/Geist-SemiBold.ttf")),
		readFile(join(process.cwd(), "public/logo.png")),
	]);
	const logoSrc = `data:image/png;base64,${logoPng.toString("base64")}`;

	return new ImageResponse(
		<div
			style={{
				display: "flex",
				width: "100%",
				height: "100%",
				backgroundColor: COLORS.site,
				backgroundImage: "radial-gradient(circle at 1px 1px, rgba(20,20,23,0.08) 1.5px, transparent 0)",
				backgroundSize: "28px 28px",
				fontFamily: "Geist",
				color: COLORS.ink,
			}}
		>
			<div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: "58px 72px" }}>
				<div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
					<div style={{ display: "flex", alignItems: "center", gap: 16 }}>
						<div
							style={{
								display: "flex",
								alignItems: "center",
								justifyContent: "center",
								width: 56,
								height: 56,
								borderRadius: 999,
								backgroundColor: COLORS.card,
								border: `2px solid ${COLORS.coral}`,
								overflow: "hidden",
							}}
						>
							<img src={logoSrc} width={44} height={44} alt="" style={{ objectFit: "contain" }} />
						</div>
						<span style={{ fontSize: 34, fontWeight: 600, letterSpacing: -1 }}>MailMonk</span>
					</div>
					<div
						style={{
							display: "flex",
							alignItems: "center",
							gap: 10,
							padding: "10px 20px",
							borderRadius: 999,
							backgroundColor: COLORS.card,
							border: `1px solid ${COLORS.border}`,
							fontSize: 20,
							fontWeight: 600,
							color: COLORS.coral,
						}}
					>
						Newsletters · Automations · API
					</div>
				</div>

				<div style={{ display: "flex", flexDirection: "column", gap: 22, maxWidth: 1000 }}>
					<span style={{ fontSize: 64, fontWeight: 600, lineHeight: 1.06, letterSpacing: -2.4 }}>
						Calm email newsletters &amp; automations built for teams
					</span>
					<span style={{ fontSize: 28, lineHeight: 1.38, color: COLORS.muted }}>
						Write issues, automate follow-ups, verify domains, and track deliverability from one clear dashboard.
					</span>
				</div>

				<div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
					<span style={{ fontSize: 24, fontWeight: 600, color: COLORS.ink }}>{getAppHost()}</span>
					<span style={{ fontSize: 20, color: COLORS.muted }}>Pay per email sent · Never per list size</span>
				</div>
			</div>
		</div>,
		{
			...size,
			fonts: [
				{ name: "Geist", data: geistRegular, weight: 400, style: "normal" },
				{ name: "Geist", data: geistSemiBold, weight: 600, style: "normal" },
			],
		}
	);
}
