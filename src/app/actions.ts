"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { isClock, isIsoDay, normalizeClock } from "@/lib/dates";
import { isCourseColor, isTaskKind, nextCourseColor, type TaskKind } from "@/lib/labels";
import { THEME_COOKIE, TIME_ZONE_COOKIE, type ThemeChoice } from "@/lib/cookies";
import { requireUserId } from "@/lib/session";

export type ActionResult = { ok: true; message?: string; id?: string } | { ok: false; error: string };

export type TaskSnapshot = {
  id: string;
  courseId: string;
  title: string;
  dueDate: string | null;
  dueTime: string | null;
  kind: TaskKind;
  notes: string | null;
  done: boolean;
  createdAt: string;
};

const YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

class InvalidInput extends Error {}

function refresh() {
  revalidatePath("/", "layout");
}

const isMissingRecord = (error: unknown) =>
  typeof error === "object" && error !== null && "code" in error && (error as { code: unknown }).code === "P2025";

async function attempt(work: () => Promise<string | void | { message?: string; id?: string }>): Promise<ActionResult> {
  try {
    const outcome = await work();
    refresh();
    if (!outcome) return { ok: true };
    return typeof outcome === "string" ? { ok: true, message: outcome } : { ok: true, ...outcome };
  } catch (error) {
    if (error instanceof InvalidInput) return { ok: false, error: error.message };
    if (isMissingRecord(error)) {
      refresh();
      return { ok: false, error: "That item no longer exists — it may have been deleted on another device." };
    }
    throw error;
  }
}

function clean(value: unknown, label: string, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed === "") return null;
  if (trimmed.length > max) throw new InvalidInput(`${label} is too long — keep it under ${max} characters.`);
  return trimmed;
}

function requiredText(value: unknown, label: string, max: number): string {
  const result = clean(value, label, max);
  if (!result) throw new InvalidInput(`${label} is required.`);
  return result;
}

function dueDate(value: unknown): string | null {
  const day = clean(value, "Due date", 10);
  if (day && !isIsoDay(day)) throw new InvalidInput("The due date isn't a valid date.");
  return day;
}

function dueTime(value: unknown): string | null {
  const raw = clean(value, "Time", 12);
  if (!raw) return null;
  const normalized = normalizeClock(raw);
  if (!normalized || !isClock(normalized)) throw new InvalidInput("The time isn't valid — try 23:59.");
  return normalized;
}

async function ownCourseId(userId: string, value: unknown): Promise<string> {
  const id = requiredText(value, "Course", 40);
  const course = await prisma.course.findFirst({ where: { id, userId }, select: { id: true } });
  if (!course) throw new InvalidInput("That course no longer exists.");
  return course.id;
}

export async function rememberTimeZone(timeZone: string): Promise<void> {
  if (!/^[A-Za-z_]+(\/[A-Za-z0-9_+-]+)*$/.test(timeZone)) return;
  const store = await cookies();
  if (store.get(TIME_ZONE_COOKIE)?.value === timeZone) return;
  store.set(TIME_ZONE_COOKIE, timeZone, { maxAge: YEAR_IN_SECONDS, sameSite: "lax", path: "/" });
}

export async function setAppearance(choice: ThemeChoice): Promise<void> {
  const store = await cookies();
  if (choice === "auto") store.delete(THEME_COOKIE);
  else store.set(THEME_COOKIE, choice, { maxAge: YEAR_IN_SECONDS, sameSite: "lax", path: "/" });
  refresh();
}

export async function saveCourse(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    const userId = await requireUserId();
    const id = clean(form.get("id"), "Course", 40);
    const color = form.get("color");
    const fields = {
      name: requiredText(form.get("name"), "Course name", 80),
      code: clean(form.get("code"), "Course code", 20),
    };
    if (id) {
      await prisma.course.update({ where: { id, userId }, data: { ...fields, ...(isCourseColor(color) ? { color } : {}) } });
      return { message: "Course saved", id };
    }
    const existing = await prisma.course.findMany({ where: { userId }, select: { color: true, sortOrder: true } });
    const created = await prisma.course.create({
      data: {
        ...fields,
        userId,
        color: isCourseColor(color) ? color : nextCourseColor(existing.map((course) => course.color)),
        sortOrder: Math.max(0, ...existing.map((course) => course.sortOrder + 1)),
      },
      select: { id: true },
    });
    return { message: `Added ${fields.name}`, id: created.id };
  });
}

export async function setCourseArchived(id: string, archived: boolean): Promise<ActionResult> {
  return attempt(async () => {
    const userId = await requireUserId();
    await prisma.course.update({ where: { id, userId }, data: { archived } });
  });
}

export async function moveCourse(id: string, direction: -1 | 1): Promise<ActionResult> {
  return attempt(async () => {
    const userId = await requireUserId();
    const courses = await prisma.course.findMany({
      where: { userId, archived: false },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true },
    });
    const from = courses.findIndex((course) => course.id === id);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= courses.length) return;
    const order = courses.map((course) => course.id);
    [order[from], order[to]] = [order[to], order[from]];
    await prisma.$transaction(order.map((courseId, index) => prisma.course.update({ where: { id: courseId, userId }, data: { sortOrder: index } })));
  });
}

export async function deleteCourse(id: string): Promise<ActionResult> {
  return attempt(async () => {
    const userId = await requireUserId();
    const course = await prisma.course.delete({ where: { id, userId } });
    return `Deleted ${course.name}`;
  });
}

export async function addTask(input: {
  id: string;
  title: string;
  courseId: string;
  dueDate: string | null;
  dueTime: string | null;
  kind: string;
}): Promise<ActionResult> {
  return attempt(async () => {
    const userId = await requireUserId();
    if (!/^[a-z0-9]{12,40}$/.test(input.id)) throw new InvalidInput("Couldn't add that task — try again.");
    const task = await prisma.task.create({
      data: {
        id: input.id,
        title: requiredText(input.title, "Task", 200),
        courseId: await ownCourseId(userId, input.courseId),
        dueDate: dueDate(input.dueDate),
        dueTime: dueTime(input.dueTime),
        kind: isTaskKind(input.kind) ? input.kind : "OTHER",
      },
      select: { id: true },
    });
    return { id: task.id };
  });
}

export async function saveTask(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  return attempt(async () => {
    const userId = await requireUserId();
    const id = clean(form.get("id"), "Task", 40);
    const kind = form.get("kind");
    const fields = {
      title: requiredText(form.get("title"), "Task", 200),
      courseId: await ownCourseId(userId, form.get("courseId")),
      dueDate: dueDate(form.get("dueDate")),
      dueTime: dueTime(form.get("dueTime")),
      kind: isTaskKind(kind) ? kind : "OTHER",
      notes: clean(form.get("notes"), "Notes", 4000),
    };
    if (id) {
      await prisma.task.update({ where: { id, course: { userId } }, data: fields });
      return { message: "Task saved", id };
    }
    const created = await prisma.task.create({ data: fields, select: { id: true } });
    return { message: "Task added", id: created.id };
  });
}

export async function setTaskDone(id: string, done: boolean): Promise<ActionResult> {
  return attempt(async () => {
    const userId = await requireUserId();
    await prisma.task.update({ where: { id, course: { userId } }, data: { done, doneAt: done ? new Date() : null } });
  });
}

export async function deleteTask(id: string): Promise<ActionResult & { snapshot?: TaskSnapshot }> {
  let snapshot: TaskSnapshot | undefined;
  const result = await attempt(async () => {
    const userId = await requireUserId();
    const task = await prisma.task.delete({ where: { id, course: { userId } } });
    snapshot = { ...task, createdAt: task.createdAt.toISOString() };
  });
  return result.ok ? { ...result, snapshot } : result;
}

export async function restoreTask(snapshot: TaskSnapshot): Promise<ActionResult> {
  return attempt(async () => {
    const userId = await requireUserId();
    await prisma.task.create({
      data: {
        id: requiredText(snapshot.id, "Task", 40),
        courseId: await ownCourseId(userId, snapshot.courseId),
        title: requiredText(snapshot.title, "Task", 200),
        dueDate: dueDate(snapshot.dueDate),
        dueTime: dueTime(snapshot.dueTime),
        kind: isTaskKind(snapshot.kind) ? snapshot.kind : "OTHER",
        notes: clean(snapshot.notes, "Notes", 4000),
        done: Boolean(snapshot.done),
        doneAt: snapshot.done ? new Date() : null,
        createdAt: new Date(snapshot.createdAt),
      },
    });
  });
}
