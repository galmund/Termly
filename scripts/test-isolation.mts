import "dotenv/config";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { serializeSignedCookie } from "better-call";
import { PrismaClient } from "../src/generated/prisma/client.ts";

const BASE = process.env.TEST_BASE_URL ?? "http://localhost:3200";
const secret = process.env.BETTER_AUTH_SECRET;
const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!secret || !connectionString) throw new Error("Set DATABASE_URL and BETTER_AUTH_SECRET in .env first.");

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
const tag = randomBytes(4).toString("hex");
const id = () => randomBytes(16).toString("hex");
const invited = new Set((process.env.ALLOWED_EMAILS ?? "").split(/[\s,]+/).map((e) => e.toLowerCase()).filter(Boolean));
const [emailA, emailB] = [...invited].filter((email) => email.endsWith("@termly.test"));
assert.ok(emailA && emailB, "ALLOWED_EMAILS needs two @termly.test addresses for this test.");

async function makeUser(email: string, courseName: string) {
  await prisma.user.deleteMany({ where: { email } });
  const user = await prisma.user.create({ data: { id: id(), email, name: email } });
  const token = id();
  await prisma.session.create({ data: { id: id(), token, userId: user.id, expiresAt: new Date(Date.now() + 3_600_000) } });
  const course = await prisma.course.create({ data: { userId: user.id, name: `${courseName} ${tag}`, color: "#3f6fd8" } });
  const task = await prisma.task.create({ data: { id: id(), courseId: course.id, title: `${courseName} task ${tag}` } });
  const cookie = (await serializeSignedCookie("better-auth.session_token", token, secret!)).split(";")[0];
  return { user, course, task, cookie };
}

const page = (path: string, cookie?: string) => fetch(`${BASE}${path}`, { headers: cookie ? { cookie } : {}, redirect: "manual" });

let a: Awaited<ReturnType<typeof makeUser>> | undefined;
let b: Awaited<ReturnType<typeof makeUser>> | undefined;
let outsiderId: string | undefined;

try {
  a = await makeUser(emailA, "Alpha");
  b = await makeUser(emailB, "Bravo");

  for (const path of ["/", "/courses"]) {
    const asA = await (await page(path, a.cookie)).text();
    assert.ok(asA.includes(a.course.name), `${path}: A sees their own course`);
    assert.ok(!asA.includes(b.course.name), `${path}: A must not see B's course`);
    const asB = await (await page(path, b.cookie)).text();
    assert.ok(asB.includes(b.course.name), `${path}: B sees their own course`);
    assert.ok(!asB.includes(a.course.name) && !asB.includes(a.task.title), `${path}: B must not see A's data`);
  }

  const anonymous = await page("/");
  assert.ok([307, 308].includes(anonymous.status), "signed-out visit redirects");
  assert.match(anonymous.headers.get("location") ?? "", /\/sign-in$/);

  const outsider = await prisma.user.create({ data: { id: id(), email: `outsider-${tag}@termly.test`, name: "Outsider" } });
  outsiderId = outsider.id;
  const outsiderToken = id();
  await prisma.session.create({ data: { id: id(), token: outsiderToken, userId: outsider.id, expiresAt: new Date(Date.now() + 3_600_000) } });
  const outsiderCookie = (await serializeSignedCookie("better-auth.session_token", outsiderToken, secret)).split(";")[0];
  const uninvited = await page("/", outsiderCookie);
  assert.ok(uninvited.status >= 300 && uninvited.status < 400 || (await uninvited.text()).includes("NEXT_REDIRECT"), "an uninvited session is turned away");

  await assert.rejects(
    prisma.task.update({ where: { id: b.task.id, course: { userId: a.user.id } }, data: { done: true } }),
    (error: { code?: string }) => error.code === "P2025",
    "a task update scoped to A cannot touch B's task"
  );
  await assert.rejects(
    prisma.course.delete({ where: { id: b.course.id, userId: a.user.id } }),
    (error: { code?: string }) => error.code === "P2025",
    "a course delete scoped to A cannot touch B's course"
  );

  const actions = readFileSync(new URL("../src/app/actions.ts", import.meta.url), "utf8");
  const writes = actions.match(/prisma\.(task|course)\.(update|delete|findMany|findFirst)\([^;]*?\)/gs) ?? [];
  assert.ok(writes.length >= 9, "found the action queries");
  for (const call of writes) assert.match(call, /userId/, `unscoped query in actions.ts: ${call.slice(0, 80)}`);
  const creates = actions.match(/prisma\.task\.create\(\{[\s\S]*?\}\);/g) ?? [];
  for (const call of creates) assert.ok(/ownCourseId|fields/.test(call), "task creates go through ownCourseId");

  console.log("Isolation OK: pages, redirects, invite list and every action query are scoped per account.");
} finally {
  await prisma.user.deleteMany({ where: { id: { in: [a?.user.id, b?.user.id, outsiderId].filter((v): v is string => !!v) } } });
  await prisma.$disconnect();
}
