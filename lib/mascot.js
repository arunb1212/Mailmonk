// Master switch and variant registry for the MailMonk 3D clay mascot.
// Set MASCOT_ENABLED to false to hide the mascot everywhere instantly, or delete
// public/mascot/, lib/mascot.js, components/Mascot.jsx, and components/CardMascotSetting.jsx.
export const MASCOT_ENABLED = true;
export const MASCOT_STORAGE_KEY = "mailmonk:mascot";
export const MASCOT_CHANGE_EVENT = "mailmonk:mascot-change";

export const MASCOT_VARIANTS = {
	zen: {
		src: "/mascot/zen.jpg",
		label: "Meditating MailMonk mascot holding an envelope",
	},
	welcome: {
		src: "/mascot/welcome.jpg",
		label: "Waving MailMonk mascot greeting you",
	},
	celebrate: {
		src: "/mascot/celebrate.jpg",
		label: "Happy MailMonk mascot launching a paper airplane",
	},
};

export function getMascotVariant(variant = "zen") {
	return MASCOT_VARIANTS[variant] ?? MASCOT_VARIANTS.zen;
}

export function readMascotEnabled() {
	if (!MASCOT_ENABLED) return false;
	if (typeof window === "undefined") return true;
	try {
		return window.localStorage.getItem(MASCOT_STORAGE_KEY) !== "off";
	} catch {
		return true;
	}
}

export function setMascotEnabled(enabled) {
	if (typeof window === "undefined") return;
	try {
		window.localStorage.setItem(MASCOT_STORAGE_KEY, enabled ? "on" : "off");
		window.dispatchEvent(new Event(MASCOT_CHANGE_EVENT));
	} catch {
		// Ignore storage quota or private-mode restrictions.
	}
}

export function subscribeMascotEnabled(onChange) {
	if (typeof window === "undefined") return () => {};
	const handleStorage = (event) => {
		if (event.key === null || event.key === MASCOT_STORAGE_KEY) onChange();
	};
	window.addEventListener(MASCOT_CHANGE_EVENT, onChange);
	window.addEventListener("storage", handleStorage);
	return () => {
		window.removeEventListener(MASCOT_CHANGE_EVENT, onChange);
		window.removeEventListener("storage", handleStorage);
	};
}
