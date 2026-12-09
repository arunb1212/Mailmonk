export default function StateEmpty({ icon: Icon, title, children }) {
	return (
		<div className="flex flex-col items-center justify-center gap-4 rounded-3xl bg-card px-6 py-16 text-center shadow-border animate-enter">
			<div className="grid size-12 place-items-center rounded-2xl bg-coral-gradient text-white shadow-xs">
				<Icon className="size-5" />
			</div>
			<p className="font-heading text-base font-semibold">{title}</p>
			{children}
		</div>
	);
}
