"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sheet } from "@/components/Sheet";
import { Kbd } from "@/components/ui";
import { ALL, useCourseFilter } from "@/lib/useCourseFilter";

export const SHORTCUTS: [keys: string[], label: string][] = [
  [["N", "/"], "Add a task"],
  [["J", "K"], "Move down / up the list"],
  [["X"], "Complete or reopen the selected task"],
  [["↵", "E"], "Open the selected task"],
  [["0"], "All courses"],
  [["1–9"], "Switch to a course"],
  [["⌘", "↵"], "Save in a sheet"],
  [["esc"], "Close / leave the field"],
  [["?"], "Show these shortcuts"],
];

export function ShortcutList() {
  return (
    <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2.5 px-4 py-3.5">
      {SHORTCUTS.map(([keys, label]) => (
        <div key={label} className="contents">
          <dt className="flex flex-wrap gap-1">
            {keys.map((key) => (
              <Kbd key={key}>{key}</Kbd>
            ))}
          </dt>
          <dd className="text-[15px] text-dim">{label}</dd>
        </div>
      ))}
    </dl>
  );
}

export const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && Boolean(target.closest("input, textarea, select, [contenteditable=true]"));

export function Shortcuts({ courseIds }: { courseIds: string[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const [, select] = useCourseFilter();
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
      if (document.querySelector("dialog[open]")) return;
      if (event.key === "?") {
        event.preventDefault();
        setHelpOpen(true);
      } else if (/^[0-9]$/.test(event.key)) {
        const index = Number(event.key);
        const target = index === 0 ? ALL : courseIds[index - 1];
        if (target) select(target);
      } else if ((event.key === "n" || event.key === "N" || event.key === "/") && pathname !== "/") {
        event.preventDefault();
        router.push("/?add=1");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [courseIds, pathname, router, select]);

  if (!helpOpen) return null;
  return (
    <Sheet title="Keyboard shortcuts" onDone={() => setHelpOpen(false)}>
      {() => (
        <div className="rounded-[12px] bg-group shadow-[var(--shadow-card)]">
          <ShortcutList />
        </div>
      )}
    </Sheet>
  );
}
