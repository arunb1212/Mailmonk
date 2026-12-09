"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Loader2, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { addAllowlistAction, removeAllowlistAction } from "@/app/admin/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/format";
import { toast } from "@/lib/toast";

// Beta access control: admins manage MongoDB allowlist entries here alongside env ALLOWED_EMAILS / ADMIN_EMAILS.
export default function CardAdminAllowlist({ entries, envAllowed = [], envAdmins = [] }) {
	const [state, action, isPending] = useActionState(addAllowlistAction, null);
	const formRef = useRef(null);

	useEffect(() => {
		if (!state) return;
		if (state.error) return void toast.error(state.error);
		if (state.savedAt) {
			toast.success(`${state.email} added to allowlist`);
			formRef.current?.reset();
		}
	}, [state]);

	return (
		<div className="flex flex-col gap-4 rounded-xl bg-card p-4 shadow-border">
			<div className="flex flex-col gap-1">
				<p className="text-sm font-medium">Beta access allowlist</p>
				<p className="text-xs text-pretty text-muted-foreground">
					Add an email address or <code className="rounded bg-muted px-1 py-0.5 text-[11px]">@domain.com</code> rule to let people sign in and use API/MCP. Removing an entry revokes their access immediately.
				</p>
			</div>

			<form ref={formRef} action={action} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
				<Input
					name="email"
					type="text"
					placeholder="user@example.com or @company.com"
					aria-label="Allowlist email or domain"
					required
					maxLength={320}
					autoComplete="off"
					spellCheck={false}
				/>
				<Input
					name="note"
					type="text"
					placeholder="Optional note (invited for beta, team...)"
					aria-label="Allowlist note"
					maxLength={200}
				/>
				<Button type="submit" disabled={isPending} className="min-w-28">
					{isPending ? (
						<Loader2 className="animate-spin" />
					) : (
						<>
							<Plus className="size-4" />
							Allow
						</>
					)}
				</Button>
			</form>

			{(envAdmins.length > 0 || envAllowed.length > 0) && (
				<div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-muted/45 px-3 py-2 text-xs">
					<span className="inline-flex items-center gap-1 font-medium text-muted-foreground">
						<ShieldCheck className="size-3.5" />
						From server env:
					</span>
					{envAdmins.map((email) => (
						<Badge key={`admin:${email}`} variant="secondary" className="font-mono text-[11px]">
							{email} (admin)
						</Badge>
					))}
					{envAllowed.map((email) => (
						<Badge key={`env:${email}`} variant="outline" className="font-mono text-[11px]">
							{email}
						</Badge>
					))}
				</div>
			)}

			{entries.length > 0 ? (
				<ul className="divide-y divide-border/70 rounded-lg border border-border/70">
					{entries.map((entry) => (
						<AllowlistRow key={entry._id ?? entry.email} entry={entry} />
					))}
				</ul>
			) : (
				<p className="rounded-lg bg-muted/35 px-3 py-4 text-center text-xs text-muted-foreground">
					No database allowlist entries yet. Entries added here work alongside server environment allowlists.
				</p>
			)}
		</div>
	);
}

function AllowlistRow({ entry }) {
	const [isPending, startTransition] = useTransition();
	const [confirming, setConfirming] = useState(false);

	function remove() {
		startTransition(async () => {
			const result = await removeAllowlistAction(entry._id ?? entry.email);
			if (result?.error) return void toast.error(result.error);
			toast.success(`Removed ${entry.email} from allowlist`);
			setConfirming(false);
		});
	}

	return (
		<li className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm">
			<div className="min-w-0 flex-1">
				<div className="flex flex-wrap items-center gap-2">
					<span className="truncate font-mono text-xs font-medium">{entry.email}</span>
					{entry.note && <span className="truncate text-xs text-muted-foreground">· {entry.note}</span>}
				</div>
				<p className="text-[11px] text-muted-foreground">
					Added {formatDate(entry.createdAt)}
					{entry.addedBy ? ` by ${entry.addedBy}` : ""}
				</p>
			</div>
			<div className="flex shrink-0 items-center gap-1.5">
				{confirming ? (
					<>
						<Button type="button" size="xs" variant="outline" onClick={() => setConfirming(false)} disabled={isPending}>
							Keep
						</Button>
						<Button type="button" size="xs" variant="destructive" onClick={remove} disabled={isPending}>
							{isPending ? <Loader2 className="size-3 animate-spin" /> : "Revoke"}
						</Button>
					</>
				) : (
					<Button
						type="button"
						size="icon-xs"
						variant="ghost"
						onClick={() => setConfirming(true)}
						aria-label={`Remove ${entry.email}`}
					>
						<Trash2 className="size-3.5 text-muted-foreground" />
					</Button>
				)}
			</div>
		</li>
	);
}
