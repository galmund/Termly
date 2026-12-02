"use client";

import { useOptimistic, useTransition } from "react";
import { setAppearance } from "@/app/actions";
import { SegmentedTrack, segmentClass } from "@/components/Segmented";
import { ShortcutList } from "@/components/Shortcuts";
import { PageHeader, SectionHeader } from "@/components/ui";
import type { ThemeChoice } from "@/lib/cookies";

const CHOICES: [ThemeChoice, string][] = [
  ["auto", "Automatic"],
  ["light", "Light"],
  ["dark", "Dark"],
];

export function SettingsView({ theme }: { theme: ThemeChoice }) {
  const [current, setCurrent] = useOptimistic(theme);
  const [, startTransition] = useTransition();

  return (
    <>
      <PageHeader title="Settings" />
      <section>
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
        Termly has no login — anyone with the link can see and edit your tasks. Keep the URL to yourself.
      </p>
    </>
  );
}
