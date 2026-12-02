export const TASK_KINDS = ["ASSIGNMENT", "EXAM", "READING", "OTHER"] as const;
export type TaskKind = (typeof TASK_KINDS)[number];

export const KIND_LABEL: Record<TaskKind, string> = {
  ASSIGNMENT: "Assignment",
  EXAM: "Exam",
  READING: "Reading",
  OTHER: "Other",
};

export const isTaskKind = (value: unknown): value is TaskKind =>
  typeof value === "string" && (TASK_KINDS as readonly string[]).includes(value);

export const COURSE_COLORS = [
  ["Indigo", "#3f6fd8"],
  ["Teal", "#1f8a9e"],
  ["Persimmon", "#d9722b"],
  ["Plum", "#8e3b8f"],
  ["Moss", "#3c8d5e"],
  ["Azalea", "#c4476a"],
  ["Mustard", "#b8890f"],
  ["Chestnut", "#8c6239"],
] as const;

export const isCourseColor = (value: unknown): value is string =>
  typeof value === "string" && COURSE_COLORS.some(([, hex]) => hex === value);

export function nextCourseColor(used: string[]): string {
  return (COURSE_COLORS.find(([, hex]) => !used.includes(hex)) ?? COURSE_COLORS[used.length % COURSE_COLORS.length])[1];
}

export function inferKind(title: string): TaskKind {
  if (/\b(exam|midterm|final|quiz|test)\b/i.test(title)) return "EXAM";
  if (/\b(hw|homework|assignment|problem set|pset|ps\d+|lab|report|paper|project|essay|milestone|exercise)\b/i.test(title)) return "ASSIGNMENT";
  if (/\b(read|reading|chapter|ch\.)/i.test(title)) return "READING";
  return "OTHER";
}
