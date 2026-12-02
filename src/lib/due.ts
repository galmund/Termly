import { daysBetween, formatDay, formatWeekday } from "@/lib/dates";

export type DueTone = "bad" | "soon" | null;
export type Due = { text: string; tone: DueTone };

export function dueLabel(task: { dueDate: string | null; dueTime: string | null; done?: boolean }, today: string): Due | null {
  if (!task.dueDate) return null;
  const time = task.dueTime ? ` · ${task.dueTime}` : "";
  if (task.done) return { text: formatDay(task.dueDate) + time, tone: null };
  const days = daysBetween(today, task.dueDate);
  if (days < 0) return { text: `Overdue · ${days === -1 ? "Yesterday" : formatDay(task.dueDate)}${time}`, tone: "bad" };
  if (days === 0) return { text: `Today${time}`, tone: "soon" };
  if (days === 1) return { text: `Tomorrow${time}`, tone: "soon" };
  if (days < 7) return { text: formatWeekday(task.dueDate) + time, tone: null };
  return { text: formatDay(task.dueDate) + time, tone: null };
}

export const toneClass = (tone: DueTone) => (tone === "bad" ? "font-semibold text-bad" : tone === "soon" ? "font-semibold text-orange" : "");

export type Bucket = "overdue" | "today" | "week" | "later" | "none";

export function bucketOf(dueDate: string | null, today: string): Bucket {
  if (!dueDate) return "none";
  const days = daysBetween(today, dueDate);
  if (days < 0) return "overdue";
  if (days === 0) return "today";
  if (days <= 7) return "week";
  return "later";
}

export const BUCKETS: { key: Bucket; title: string }[] = [
  { key: "overdue", title: "Overdue" },
  { key: "today", title: "Today" },
  { key: "week", title: "Next 7 days" },
  { key: "later", title: "Later" },
  { key: "none", title: "No date" },
];
