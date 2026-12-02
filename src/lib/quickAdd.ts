import { addDays, daysBetween, isIsoDay, weekdayOf } from "@/lib/dates";
import { inferKind, type TaskKind } from "@/lib/labels";

export type QuickAdd = {
  title: string;
  dueDate: string | null;
  dueTime: string | null;
  courseId: string | null;
  kind: TaskKind;
};

const WEEKDAYS: Record<string, number> = {
  sun: 0, sunday: 0,
  mon: 1, monday: 1,
  tue: 2, tues: 2, tuesday: 2,
  wed: 3, wednesday: 3,
  thu: 4, thur: 4, thurs: 4, thursday: 4,
  fri: 5, friday: 5,
  sat: 6, saturday: 6,
};

const squash = (value: string) => value.toLowerCase().replace(/[\s-]/g, "");

function dayMonth(token: string, today: string): string | null {
  const match = token.match(/^(\d{1,2})[/.](\d{1,2})$/);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(today.slice(0, 4));
  const build = (y: number) => `${y}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  let candidate = build(year);
  if (!isIsoDay(candidate)) return null;
  if (daysBetween(today, candidate) < -30) candidate = build(year + 1);
  return isIsoDay(candidate) ? candidate : null;
}

export function parseQuickAdd(raw: string, today: string, courses: { id: string; name: string; code: string | null }[]): QuickAdd {
  let dueDate: string | null = null;
  let dueTime: string | null = null;
  let courseId: string | null = null;
  const keep: string[] = [];

  for (const word of raw.trim().split(/\s+/).filter(Boolean)) {
    const token = word.toLowerCase().replace(/,$/, "");
    if (token === "today" || token === "tod" || token === "tonight") dueDate = today;
    else if (["tomorrow", "tmrw", "tmr", "tom"].includes(token)) dueDate = addDays(today, 1);
    else if (token in WEEKDAYS) {
      const ahead = (WEEKDAYS[token] - weekdayOf(today) + 7) % 7 || 7;
      dueDate = addDays(today, ahead);
    } else if (dayMonth(token, today)) dueDate = dayMonth(token, today);
    else if (/^([01]?\d|2[0-3]):[0-5]\d$/.test(token)) dueTime = token.padStart(5, "0");
    else if (token.startsWith("#") && token.length > 1) {
      const query = squash(token.slice(1));
      const match =
        courses.find((course) => course.code && squash(course.code) === query) ??
        courses.find((course) => squash(course.name).startsWith(query)) ??
        courses.find((course) => course.code && squash(course.code).startsWith(query));
      if (match) courseId = match.id;
      else keep.push(word);
    } else keep.push(word);
  }

  while (keep.length > 1 && /^(due|by|on|at)$/i.test(keep[keep.length - 1])) keep.pop();
  const title = keep.join(" ");
  return { title, dueDate, dueTime, courseId, kind: inferKind(title) };
}
