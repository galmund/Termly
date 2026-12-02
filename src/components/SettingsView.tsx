"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setAppearance } from "@/app/actions";
import { SegmentedTrack, segmentClass } from "@/components/Segmented";
import { ShortcutList } from "@/components/Shortcuts";
import { PageHeader, SectionHeader } from "@/components/ui";
import { authClient } from "@/lib/auth-client";
import type { ThemeChoice } from "@/lib/cookies";
import { clearQueue } from "@/lib/queue";

export type Account = { name: string; email: string; image: string | null };

const CHOICES: [ThemeChoice, string][] = [
  ["auto", "Automatic"],
  ["light", "Light"],
  ["dark", "Dark"],
];

async function signOut() {
  await authClient.signOut();
  clearQueue();
  navigator.serviceWorker?.controller?.postMessage("forget-pages");
  window.location.replace("/sign-in");
}

function AccountCard({ account }: { account: Account }) {
  const [leaving, setLeaving] = useState(false);
  return (
    <div className="card flex items-center gap-3 p-3 pl-4">
      {account.image ? (
        <img src={account.image} alt="" width={40} height={40} referrerPolicy="no-referrer" className="size-10 shrink-0 rounded-full" />
      ) : (
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-[16px] font-semibold text-accent">
          {account.name.trim().charAt(0).toUpperCase() || "?"}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[16px] font-semibold text-ink">{account.name}</p>
        <p className="truncate text-[14px] text-dim">{account.email}</p>
      </div>
      <button
        type="button"
        disabled={leaving}
        onClick={() => {
          setLeaving(true);
          void signOut().catch(() => setLeaving(false));
        }}
        className="pressable h-9 shrink-0 rounded-[10px] bg-fill px-3.5 text-[15px] font-semibold text-bad disabled:opacity-60"
      >
        {leaving ? "Signing out…" : "Sign out"}
      </button>
    </div>
  );
}

export function SettingsView({ theme, account }: { theme: ThemeChoice; account: Account }) {
  const [current, setCurrent] = useOptimistic(theme);
  const [, startTransition] = useTransition();

  return (
    <>
      <PageHeader title="Settings" />
      <section>
        <SectionHeader title="Account" />
        <AccountCard account={account} />
      </section>
      <section className="mt-8">
        <SectionHeader title="Appearance" />
        <SegmentedTrack label="Appearance">
          {CHOICES.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={current === value}
              onClick={() =>
                startTransition(async () => {
                  setCurrent(value);
                  await setAppearance(value);
                })
              }
              className={segmentClass(current === value)}
            >
              {label}
            </button>
          ))}
        </SegmentedTrack>
      </section>
      <section className="mt-8 hidden [@media(hover:hover)]:block">
        <SectionHeader title="Keyboard shortcuts" />
        <div className="card">
          <ShortcutList />
        </div>
      </section>
      <p className="mt-8 px-1 text-[13px] leading-snug text-dim">
        Your courses and tasks are private to this Google account. Friends who sign in get their own empty Termly.
      </p>
    </>
  );
}
