"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, ChevronDown, ChevronUp, Pencil, Plus } from "lucide-react";
import type { CSSProperties } from "react";
import { moveCourse } from "@/app/actions";
import { CourseSheet } from "@/components/CourseSheet";
import { safely, useToast } from "@/components/Toast";
import { EmptyState, IconButton, PageHeader, SectionHeader } from "@/components/ui";
import type { CourseRow, TaskRow } from "@/lib/data";
import { plural } from "@/lib/dates";
import { useToday } from "@/lib/device";
import { bucketOf, dueLabel } from "@/lib/due";
import { nextCourseColor } from "@/lib/labels";

export function CoursesView({
  courses,
  tasks,
  serverToday,
  startNew,
}: {
  courses: CourseRow[];
  tasks: TaskRow[];
  serverToday: string;
  startNew: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const today = useToday(serverToday);
  const [, startTransition] = useTransition();
  const [editing, setEditing] = useState<{ course?: CourseRow } | null>(startNew ? {} : null);
  const active = courses.filter((course) => !course.archived);
  const archived = courses.filter((course) => course.archived);

  const move = (id: string, direction: -1 | 1) =>
    startTransition(async () => {
      const result = await safely(moveCourse(id, direction));
      if (!result.ok) toast({ message: result.error, tone: "bad" });
    });

  const card = (course: CourseRow, index: number) => {
    const mine = tasks.filter((task) => task.courseId === course.id);
    const open = mine.filter((task) => !task.done);
    const doneCount = mine.length - open.length;
    const overdue = open.filter((task) => bucketOf(task.dueDate, today) === "overdue").length;
    const next = open.find((task) => task.dueDate);
    const nextDue = next ? dueLabel(next, today) : null;
    const pct = mine.length ? Math.round((doneCount / mine.length) * 100) : 0;
    return (
      <li key={course.id} className="card flex items-center gap-1 py-1 pl-1 pr-1.5" style={{ "--c": course.color } as CSSProperties}>
        <button
          type="button"
          onClick={() => (course.archived ? setEditing({ course }) : router.push(`/?course=${course.id}`))}
          className="pressable flex min-w-0 flex-1 items-center gap-3.5 rounded-[12px] px-3 py-3 text-left"
        >
          <span
            className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-[11px] text-center text-[12.5px] font-bold leading-[1.05] tracking-[-0.01em]"
            style={{ backgroundColor: `color-mix(in srgb, ${course.color} 15%, transparent)`, color: course.color }}
          >
            {(course.code || course.name.slice(0, 3)).split(" ").map((part, i) => (
              <span key={i} className="block">
                {part}
              </span>
            ))}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[16.5px] font-semibold">{course.name}</span>
            <span className="tnum mt-0.5 block truncate text-[13px] text-dim">
              {overdue ? <span className="font-semibold text-bad">{overdue} overdue · </span> : null}
              {open.length ? `${open.length} open` : "Nothing open"}
              {next && nextDue ? ` · next: ${next.title} — ${nextDue.text}` : ""}
            </span>
            <span className="mt-2 block h-1 overflow-hidden rounded-full bg-fill" aria-label={`${doneCount} of ${mine.length} done`}>
              <span className="block h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: course.color }} />
            </span>
          </span>
        </button>
        {!course.archived && active.length > 1 ? (
          <span className="hidden flex-col sm:flex">
            <button type="button" aria-label={`Move ${course.name} up`} disabled={index === 0} onClick={() => move(course.id, -1)} className="press-fade flex h-7 w-8 items-center justify-center text-dim disabled:opacity-25">
              <ChevronUp className="h-4 w-4" />
            </button>
            <button type="button" aria-label={`Move ${course.name} down`} disabled={index === active.length - 1} onClick={() => move(course.id, 1)} className="press-fade flex h-7 w-8 items-center justify-center text-dim disabled:opacity-25">
              <ChevronDown className="h-4 w-4" />
            </button>
          </span>
        ) : null}
        <button
          type="button"
          aria-label={`Edit ${course.name}`}
          onClick={() => setEditing({ course })}
          className="pressable flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-dim hover:bg-fill"
        >
          <Pencil className="h-[17px] w-[17px]" />
        </button>
      </li>
    );
  };

  return (
    <>
      <PageHeader
        eyebrow="This semester"
        title="Courses"
        subtitle={active.length ? plural(active.length, "course") : "None yet"}
        trailing={
          <IconButton label="Add course" onClick={() => setEditing({})}>
            <Plus className="h-[22px] w-[22px]" strokeWidth={2.4} />
          </IconButton>
        }
      />

      {active.length > 0 ? (
        <ul className="rise-in flex flex-col gap-2.5">{active.map(card)}</ul>
      ) : (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="No courses yet"
          hint="Add the courses you're taking. Each one gets a colour so you can spot it in the task list."
        >
          <button
            type="button"
            onClick={() => setEditing({})}
            className="pressable inline-flex h-11 items-center gap-1.5 rounded-[12px] bg-accent px-[18px] text-[15px] font-semibold text-on-accent"
          >
            <Plus className="h-[18px] w-[18px]" strokeWidth={2.4} />
            Add course
          </button>
        </EmptyState>
      )}

      {archived.length > 0 ? (
        <section className="mt-8">
          <SectionHeader title="Archived" trailing={archived.length} />
          <ul className="flex flex-col gap-2.5 opacity-75">{archived.map(card)}</ul>
        </section>
      ) : null}

      {editing ? (
        <CourseSheet
          key={editing.course?.id ?? "new"}
          course={editing.course}
          defaultColor={nextCourseColor(courses.map((course) => course.color))}
          onDone={() => {
            setEditing(null);
            if (startNew) window.history.replaceState(null, "", "/courses");
          }}
        />
      ) : null}
    </>
  );
}
