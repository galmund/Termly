import type { CSSProperties, ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  trailing,
}: {
  eyebrow?: ReactNode;
  title: string;
  subtitle?: ReactNode;
  trailing?: ReactNode;
}) {
  return (
    <header className="flex items-end gap-3 px-0.5 pb-4 pt-[calc(var(--safe-top)+22px)] lg:pt-8">
      <div className="min-w-0 flex-1">
        {eyebrow ? <div className="mb-0.5 flex items-center gap-1.5 text-[13px] font-semibold text-dim">{eyebrow}</div> : null}
        <h1 className="text-[34px] font-bold leading-[1.12] tracking-[-0.03em] [overflow-wrap:anywhere] lg:text-[30px]">{title}</h1>
        {subtitle ? <div className="tnum mt-1 flex flex-wrap gap-x-1.5 text-[15px] text-dim">{subtitle}</div> : null}
      </div>
      {trailing ? <div className="shrink-0">{trailing}</div> : null}
    </header>
  );
}

export function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="pressable flex h-10 w-10 items-center justify-center rounded-full bg-fill text-accent"
    >
      {children}
    </button>
  );
}

export function SectionHeader({
  title,
  trailing,
  tone,
}: {
  title: ReactNode;
  trailing?: ReactNode;
  tone?: "bad";
}) {
  return (
    <div
      className={`mb-2 flex items-baseline justify-between gap-3 px-1 text-[13px] font-semibold uppercase tracking-[0.03em] ${
        tone === "bad" ? "text-bad" : "text-dim"
      }`}
    >
      <h2>{title}</h2>
      {trailing ? <div className="tnum shrink-0 font-medium normal-case tracking-normal">{trailing}</div> : null}
    </div>
  );
}

export function GroupedList({ children, inset = 16 }: { children: ReactNode; inset?: number }) {
  return (
    <ul className="separated card overflow-hidden" style={{ "--inset": `${inset}px` } as CSSProperties}>
      {children}
    </ul>
  );
}

export function EmptyState({
  icon,
  title,
  hint,
  children,
}: {
  icon?: ReactNode;
  title: string;
  hint?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="rise-in flex flex-col items-center px-5 pb-8 pt-12 text-center">
      {icon ? <div className="mb-4 flex h-13 w-13 items-center justify-center rounded-full bg-fill text-dim">{icon}</div> : null}
      <p className="text-[19px] font-bold tracking-[-0.02em]">{title}</p>
      {hint ? <p className="mt-1.5 max-w-[34ch] text-[15px] leading-snug text-dim">{hint}</p> : null}
      {children ? <div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div> : null}
    </div>
  );
}

export function Button({
  children,
  onClick,
  primary = false,
  tone,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  primary?: boolean;
  tone?: "bad";
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      className={`pressable inline-flex h-11 items-center justify-center gap-1.5 rounded-[12px] px-[18px] text-[15px] font-semibold ${
        primary ? "bg-accent text-on-accent" : tone === "bad" ? "bg-fill text-bad" : "bg-fill text-accent"
      }`}
    >
      {children}
    </button>
  );
}

export function CourseDot({ color, size = 10 }: { color: string; size?: number }) {
  return <span aria-hidden className="inline-block shrink-0 rounded-full" style={{ width: size, height: size, backgroundColor: color }} />;
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-block min-w-[22px] rounded-[6px] border-[0.5px] border-line bg-fill px-[7px] py-1 text-center font-sans text-[11.5px] font-semibold leading-none text-dim">
      {children}
    </kbd>
  );
}
