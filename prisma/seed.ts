import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.ts";
import type { TaskKind } from "../src/generated/prisma/enums.ts";

const firstSet = (...values: (string | undefined)[]) => values.find((value) => value && value.trim() !== "");

const connectionString = firstSet(process.env.DIRECT_URL, process.env.DATABASE_URL);
if (!connectionString) throw new Error("Set DATABASE_URL (see .env.example) before seeding.");

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const today = new Intl.DateTimeFormat("en-CA", { timeZone: process.env.SEED_TZ ?? "Asia/Jerusalem" }).format(new Date());
const day = (offset: number) => {
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
};

const COURSES = [
  { key: "algo", name: "Algorithms", code: "CS 2041", color: "#3f6fd8" },
  { key: "linalg", name: "Linear Algebra", code: "MATH 1102", color: "#1f8a9e" },
  { key: "psych", name: "Intro to Psychology", code: "PSY 1001", color: "#d9722b" },
  { key: "db", name: "Databases", code: "CS 2310", color: "#8e3b8f" },
] as const;

type SeedTask = [course: (typeof COURSES)[number]["key"], title: string, due: number | null, time: string | null, kind: TaskKind, extra?: { notes?: string; done?: boolean }];

const TASKS: SeedTask[] = [
  ["linalg", "Homework 8: eigenvalues & diagonalization", -1, "23:59", "ASSIGNMENT"],
  ["algo", "Read CLRS ch. 24 — shortest paths", 0, null, "READING"],
  ["db", "SQL lab 5: joins and subqueries", 0, "23:59", "ASSIGNMENT", { notes: "Submit the .sql file and a screenshot of the query plan." }],
  ["psych", "Read Myers ch. 7 (Memory)", 1, null, "READING"],
  ["algo", "Problem set 6 — dynamic programming", 2, "23:59", "ASSIGNMENT", { notes: "Questions 1–5. Q4 is the knapsack variant from Tuesday's lecture." }],
  ["linalg", "Quiz 4", 3, "10:15", "EXAM"],
  ["db", "Project milestone 2 — ER diagram", 4, "18:00", "ASSIGNMENT"],
  ["psych", "Response paper: memory & sleep", 6, null, "ASSIGNMENT"],
  ["algo", "Midterm — graphs & greedy", 9, "09:00", "EXAM", { notes: "Room 204. One A4 cheat sheet allowed." }],
  ["db", "Final exam", 38, "09:00", "EXAM"],
  ["linalg", "Review lecture notes 9–10", null, null, "READING"],
  ["psych", "Sign up for research participation hours", null, null, "OTHER"],
  ["algo", "Problem set 5 — divide & conquer", -5, "23:59", "ASSIGNMENT", { done: true }],
  ["linalg", "Homework 7: determinants", -8, "23:59", "ASSIGNMENT", { done: true }],
  ["psych", "Read Myers ch. 6 (Learning)", -6, null, "READING", { done: true }],
  ["db", "SQL lab 4: aggregation", -7, "23:59", "ASSIGNMENT", { done: true }],
];

async function main() {
  const email = process.env.SEED_EMAIL?.trim().toLowerCase();
  const user = email
    ? await prisma.user.findUnique({ where: { email } })
    : await prisma.user.findFirst({ orderBy: { createdAt: "asc" } });
  if (!user) {
    console.log(email ? `Skipped: no account for ${email} yet. Sign in once, then seed.` : "Skipped: sign in once so there's an account to seed.");
    return;
  }
  const existing = await prisma.course.count({ where: { userId: user.id } });
  if (existing > 0 && process.env.SEED_FORCE !== "1") {
    console.log(`Skipped: ${user.email} already has ${existing} course(s). Run with SEED_FORCE=1 to wipe and reseed.`);
    return;
  }
  if (existing > 0) await prisma.course.deleteMany({ where: { userId: user.id } });

  const ids = new Map<string, string>();
  for (const [index, course] of COURSES.entries()) {
    const created = await prisma.course.create({
      data: { userId: user.id, name: course.name, code: course.code, color: course.color, sortOrder: index },
    });
    ids.set(course.key, created.id);
  }

  await prisma.task.createMany({
    data: TASKS.map(([course, title, due, time, kind, extra]) => ({
      courseId: ids.get(course)!,
      title,
      dueDate: due === null ? null : day(due),
      dueTime: time,
      kind,
      notes: extra?.notes ?? null,
      done: extra?.done ?? false,
      doneAt: extra?.done ? new Date() : null,
    })),
  });

  console.log(`Seeded ${COURSES.length} courses and ${TASKS.length} tasks around ${today}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
