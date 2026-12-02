import { cache } from "react";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { THEME_COOKIE, TIME_ZONE_COOKIE, type ThemeChoice } from "@/lib/cookies";
import { todayIn } from "@/lib/dates";
import { requireUserId } from "@/lib/session";

export const getCourses = cache(async () =>
  prisma.course.findMany({
    where: { userId: await requireUserId() },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: { _count: { select: { tasks: true } } },
  })
);

export const getTasks = cache(async () =>
  prisma.task.findMany({
    where: { course: { userId: await requireUserId() } },
    orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { dueTime: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
  })
);

export type CourseRow = Awaited<ReturnType<typeof getCourses>>[number];
export type TaskRow = Awaited<ReturnType<typeof getTasks>>[number];

export async function getServerToday(): Promise<string> {
  const store = await cookies();
  return todayIn(store.get(TIME_ZONE_COOKIE)?.value ?? "Asia/Jerusalem");
}

export async function getThemeChoice(): Promise<ThemeChoice> {
  const value = (await cookies()).get(THEME_COOKIE)?.value;
  return value === "light" || value === "dark" ? value : "auto";
}

export type SidebarCourse = { id: string; name: string; color: string; open: number; overdue: number };

export async function getSidebarCourses(): Promise<SidebarCourse[]> {
  const [courses, today] = await Promise.all([getCourses(), getServerToday()]);
  const userId = await requireUserId();
  const [open, overdue] = await Promise.all([
    prisma.task.groupBy({ by: ["courseId"], where: { done: false, course: { userId } }, _count: true }),
    prisma.task.groupBy({ by: ["courseId"], where: { done: false, dueDate: { lt: today }, course: { userId } }, _count: true }),
  ]);
  const count = (rows: { courseId: string; _count: number }[], id: string) => rows.find((row) => row.courseId === id)?._count ?? 0;
  return courses
    .filter((course) => !course.archived)
    .map((course) => ({ id: course.id, name: course.name, color: course.color, open: count(open, course.id), overdue: count(overdue, course.id) }));
}
