const DAY_MS = 86_400_000;

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;

const toDate = (day: string) => new Date(`${day}T00:00:00Z`);
const toDay = (date: Date) => date.toISOString().slice(0, 10);

export function isIsoDay(value: string): boolean {
  return ISO_DAY.test(value) && !Number.isNaN(toDate(value).getTime()) && toDay(toDate(value)) === value;
}

export function isClock(value: string): boolean {
  return CLOCK.test(value);
}

export function normalizeClock(value: string): string | null {
  const match = value.trim().match(/^(\d{1,2})(?:\s*[:.hH]?\s*(\d{2}))?$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2] ?? 0);
  if (hours > 23 || minutes > 59) return null;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function addDays(day: string, amount: number): string {
  return toDay(new Date(toDate(day).getTime() + amount * DAY_MS));
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toDate(to).getTime() - toDate(from).getTime()) / DAY_MS);
}

export const weekdayOf = (day: string) => toDate(day).getUTCDay();

const parts = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const longWeekday = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" });

function pieces(day: string) {
  const found = Object.fromEntries(parts.formatToParts(toDate(day)).map((part) => [part.type, part.value]));
  return { weekday: found.weekday, day: found.day, month: found.month };
}

export function formatDay(day: string): string {
  const { weekday, day: date, month } = pieces(day);
  return `${weekday} ${date} ${month}`;
}

export function formatShortDay(day: string): string {
  const { day: date, month } = pieces(day);
  return `${date} ${month}`;
}

export const formatWeekday = (day: string) => longWeekday.format(toDate(day));

export function todayIn(timeZone: string, now = new Date()): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone }).format(now);
  } catch {
    return new Intl.DateTimeFormat("en-CA").format(now);
  }
}

export const plural = (count: number, word: string, many = `${word}s`) =>
  `${count} ${count === 1 ? word : many}`;
