"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { BookOpen, CircleCheck, NotebookPen, Plus } from "lucide-react";
import { addTask, deleteTask, restoreTask } from "@/app/actions";
import { QuickAdd } from "@/components/QuickAdd";
import { saveOrQueue } from "@/components/QueueSync";
import { isTyping } from "@/components/Shortcuts";
import { TaskItem } from "@/components/TaskItem";
import { TaskSheet } from "@/components/TaskSheet";
import { safely, useToast } from "@/components/Toast";
import { CourseDot, EmptyState, GroupedList, IconButton, PageHeader, SectionHeader } from "@/components/ui";
import type { CourseRow, TaskRow } from "@/lib/data";
import { daysBetween, formatDay, plural } from "@/lib/dates";
import { BUCKETS, bucketOf, dueLabel } from "@/lib/due";
import { useToday } from "@/lib/device";
import type { QuickAdd as Parsed } from "@/lib/quickAdd";
import { useQueuedEdits } from "@/lib/queue";
import { ALL, useCourseFilter } from "@/lib/useCourseFilter";

type Change = { type: "add"; task: TaskRow } | { type: "done"; id: string; done: boolean } | { type: "remove"; id: string };

function reduce(tasks: TaskRow[], change: Change): TaskRow[] {
  switch (change.type) {
    case "add":
      return tasks.some((task) => task.id === change.task.id) ? tasks : [...tasks, change.task];
    case "done":
      return tasks.map((task) => (task.id === change.id ? { ...task, done: change.done, doneAt: change.done ? new Date() : null } : task));
    case "remove":
      return tasks.filter((task) => task.id !== change.id);
  }
}

const SETTLE_MS = 380;
const ROW_INSET = 16 + 24 + 12;

const newId = () => crypto.randomUUID().replace(/-/g, "");
const time = (value: Date | string | null) => (value ? new Date(value).getTime() : 0);
const byDue = (a: TaskRow, b: TaskRow) =>
  (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999") ||
  (a.dueTime ?? "99").localeCompare(b.dueTime ?? "99") ||
  time(a.createdAt) - time(b.createdAt);

const without = (record: Record<string, boolean>, key: string) => {
  const next = { ...record };
  delete next[key];
  return next;
};

export function TasksView({
  courses,
  tasks,
  serverToday,
  initialTaskId,
  focusAdd,
}: {
  courses: CourseRow[];
  tasks: TaskRow[];
  serverToday: string;
  initialTaskId?: string;
  focusAdd?: boolean;
}) {
  const toast = useToast();
  const today = useToday(serverToday);
  const [filter, select] = useCourseFilter();
  const [, startTransition] = useTransition();
  const [optimistic, apply] = useOptimistic(tasks, reduce);
  const queued = useQueuedEdits();
  const [settling, setSettling] = useState<Record<string, boolean>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [flashId, setFlashId] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [lastCourseId, setLastCourseId] = useState<string | null>(null);
  const linked = initialTaskId ? tasks.find((task) => task.id === initialTaskId) : undefined;
  const [editing, setEditing] = useState<{ task?: TaskRow } | null>(linked ? { task: linked } : null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const active = courses.filter((course) => !course.archived);
  const course = active.find((item) => item.id === filter) ?? null;
  const courseById = new Map(courses.map((item) => [item.id, item]));
  const archived = new Set(courses.filter((item) => item.archived).map((item) => item.id));
  const defaultCourseId = course?.id ?? (lastCourseId && active.some((item) => item.id === lastCourseId) ? lastCourseId : active[0]?.id) ?? "";

  const merged = optimistic.map((task) => {
    const edit = queued.find((entry) => entry.key === `task:${task.id}`);
    return edit ? { ...task, done: edit.args[1] } : task;
  });
  const scoped = merged.filter((task) => (course ? task.courseId === course.id : !archived.has(task.courseId)));
  const open = scoped.filter((task) => !task.done).sort(byDue);
  const done = scoped.filter((task) => task.done).sort((a, b) => time(b.doneAt) - time(a.doneAt));
  const groups = BUCKETS.map((bucket) => ({ ...bucket, items: open.filter((task) => bucketOf(task.dueDate, today) === bucket.key) })).filter(
    (group) => group.items.length > 0
  );

  const urlFor = (courseId: string | null) => (courseId ? `/?course=${encodeURIComponent(courseId)}` : "/");

  useEffect(() => {
    if (!focusAdd) return;
    inputRef.current?.focus();
    window.history.replaceState(null, "", urlFor(new URLSearchParams(window.location.search).get("course")));
  }, [focusAdd]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => clearTimeout(timer));
  }, []);

  const commit = (id: string, value: boolean) => {
    startTransition(async () => {
      apply({ type: "done", id, done: value });
      setSettling((current) => without(current, id));
      const result = await saveOrQueue({ key: `task:${id}`, action: "taskDone", args: [id, value] });
      if (!result.ok) toast({ message: result.error, tone: "bad" });
    });
  };

  const cancelSettle = (id: string) => {
    const timer = timers.current.get(id);
    if (!timer) return false;
    clearTimeout(timer);
    timers.current.delete(id);
    setSettling((current) => without(current, id));
    return true;
  };

  const toggle = (task: TaskRow, viaKeyboard: boolean) => {
    if (cancelSettle(task.id)) return;
    const next = !task.done;
    if (viaKeyboard || !next) {
      if (viaKeyboard && next && !showDone && selected === task.id) {
        const rows = [...document.querySelectorAll<HTMLElement>("[data-task]")];
        const index = rows.findIndex((row) => row.dataset.task === task.id);
        setSelected((rows[index + 1] ?? rows[index - 1])?.dataset.task ?? null);
      }
      commit(task.id, next);
    } else {
      setSettling((current) => ({ ...current, [task.id]: true }));
      timers.current.set(
        task.id,
        setTimeout(() => {
          timers.current.delete(task.id);
          commit(task.id, true);
        }, SETTLE_MS)
      );
    }
    toast({
      message: `${next ? "Completed" : "Reopened"} “${task.title}”`,
      action: {
        label: "Undo",
        run: () => {
          if (!cancelSettle(task.id)) commit(task.id, task.done);
        },
      },
    });
  };

  const add = (parsed: Parsed & { courseId: string }) => {
    const id = newId();
    const now = new Date();
    const task: TaskRow = { ...parsed, id, notes: null, done: false, doneAt: null, createdAt: now, updatedAt: now };
    setFlashId(id);
    setLastCourseId(parsed.courseId);
    startTransition(async () => {
      apply({ type: "add", task });
      const result = await safely(addTask({ id, ...parsed }));
      if (!result.ok) toast({ message: result.error, tone: "bad" });
    });
    const target = courseById.get(parsed.courseId);
    const due = dueLabel(task, today);
    const hidden = course !== null && course.id !== parsed.courseId;
    toast({
      message: `Added to ${target?.name ?? "course"}${due ? ` · ${due.text}` : ""}`,
      action: hidden ? { label: "Show", run: () => select(parsed.courseId) } : undefined,
    });
  };

  const remove = (task: TaskRow) => {
    startTransition(async () => {
      apply({ type: "remove", id: task.id });
      const result = await safely(deleteTask(task.id));
      if (!result.ok) {
        toast({ message: result.error, tone: "bad" });
        return;
      }
      const snapshot = result.snapshot;
      toast({
        message: `Deleted “${task.title}”`,
        action: snapshot
          ? {
              label: "Undo",
              run: () =>
                startTransition(async () => {
                  apply({ type: "add", task });
                  const restored = await safely(restoreTask(snapshot));
                  if (!restored.ok) toast({ message: restored.error, tone: "bad" });
                }),
            }
          : undefined,
      });
    });
  };

  const closeEditor = () => {
    setEditing(null);
    if (initialTaskId) window.history.replaceState(null, "", urlFor(course?.id ?? null));
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target) || document.querySelector("dialog[open]")) return;
      const key = event.key;
      if (key === "n" || key === "N" || key === "/") {
        if (!inputRef.current) return;
        event.preventDefault();
        inputRef.current.focus();
        inputRef.current.scrollIntoView({ block: "nearest" });
        return;
      }
      if ((key === "Enter" || key === " ") && event.target instanceof HTMLElement && event.target.closest("button, a")) return;
      if (key === "j" || key === "ArrowDown" || key === "k" || key === "ArrowUp") {
        const rows = [...document.querySelectorAll<HTMLElement>("[data-task]")];
        if (rows.length === 0) return;
        event.preventDefault();
        const step = key === "j" || key === "ArrowDown" ? 1 : -1;
        const current = rows.findIndex((row) => row.dataset.task === selected);
        const index = current < 0 ? (step > 0 ? 0 : rows.length - 1) : Math.min(rows.length - 1, Math.max(0, current + step));
        setSelected(rows[index].dataset.task ?? null);
        rows[index].scrollIntoView({ block: "nearest" });
        return;
      }
      const task = selected ? merged.find((item) => item.id === selected) : undefined;
      if (!task) return;
      if (key === "x" || key === " ") {
        event.preventDefault();
        toggle(task, true);
      } else if (key === "Enter" || key === "e") {
        event.preventDefault();
        setEditing({ task });
      } else if (key === "Escape") {
        setSelected(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const row = (task: TaskRow) => (
    <TaskItem
      key={task.id}
      task={task}
      done={settling[task.id] ?? task.done}
      course={courseById.get(task.courseId)}
      showCourse={!course}
      today={today}
      selected={selected === task.id}
      flash={flashId === task.id}
      onToggle={() => toggle(task, false)}
      onOpen={() => {
        setSelected(task.id);
        setEditing({ task });
      }}
    />
  );

  return (
    <>
      <PageHeader
        eyebrow={
          course ? (
            <>
              <CourseDot color={course.color} />
              {course.code || "Course"}
            </>
          ) : (
            formatDay(today)
          )
        }
        title={course ? course.name : "All courses"}
        subtitle={active.length > 0 ? <Summary tasks={scoped} today={today} /> : undefined}
        trailing={
          active.length > 0 ? (
            <IconButton label="New task with details" onClick={() => setEditing({})}>
              <Plus className="h-[22px] w-[22px]" strokeWidth={2.4} />
            </IconButton>
          ) : undefined
        }
      />

      {active.length > 0 ? (
        <nav aria-label="Filter by course" className="mb-3.5 flex flex-wrap gap-2 lg:hidden">
          <FilterChip active={!course} onClick={() => select(ALL)} label="All" count={merged.filter((task) => !task.done && !archived.has(task.courseId)).length} overdue={merged.some((task) => !task.done && !archived.has(task.courseId) && bucketOf(task.dueDate, today) === "overdue")} />
          {active.map((item) => {
            const mine = merged.filter((task) => task.courseId === item.id && !task.done);
            return (
              <FilterChip
                key={item.id}
                active={course?.id === item.id}
                onClick={() => select(item.id)}
                label={item.name}
                color={item.color}
                count={mine.length}
                overdue={mine.some((task) => bucketOf(task.dueDate, today) === "overdue")}
              />
            );
          })}
        </nav>
      ) : null}

      {active.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="Add your first course"
          hint="Tasks are grouped by course. Add the courses you're taking this semester, then start adding what's due."
        >
          <Link href="/courses?new=1" className="pressable inline-flex h-11 items-center gap-1.5 rounded-[12px] bg-accent px-[18px] text-[15px] font-semibold text-on-accent">
            <Plus className="h-[18px] w-[18px]" strokeWidth={2.4} />
            Add course
          </Link>
        </EmptyState>
      ) : (
        <>
          <QuickAdd
            key={course?.id ?? ALL}
            courses={active}
            defaultCourseId={defaultCourseId}
            lockedCourseId={course?.id ?? null}
            today={today}
            inputRef={inputRef}
            onAdd={add}
          />

          {scoped.length === 0 ? (
            <EmptyState
              icon={<NotebookPen className="h-6 w-6" />}
              title={course ? `Nothing for ${course.name} yet` : "No tasks yet"}
              hint={
                <>
                  Type a task above and press Enter. Add a day like <b className="font-semibold text-ink">fri</b>,{" "}
                  <b className="font-semibold text-ink">tmrw</b> or <b className="font-semibold text-ink">12/9</b> and it gets a due date.
                </>
              }
            />
          ) : open.length === 0 ? (
            <EmptyState
              icon={<CircleCheck className="h-6 w-6" />}
              title="All caught up"
              hint={course ? `Everything for ${course.name} is done.` : "Nothing open across your courses."}
            />
          ) : null}

          {groups.map((group) => (
            <section key={group.key} className="mt-6">
              <SectionHeader title={group.title} trailing={group.items.length} tone={group.key === "overdue" ? "bad" : undefined} />
              <GroupedList inset={ROW_INSET}>{group.items.map(row)}</GroupedList>
            </section>
          ))}

          {done.length > 0 ? (
            <section className="mt-6">
              <SectionHeader
                title="Done"
                trailing={
                  <button type="button" onClick={() => setShowDone((value) => !value)} className="press-fade px-1 text-[14px] font-semibold text-accent">
                    {showDone ? "Hide" : `Show ${done.length}`}
                  </button>
                }
              />
              {showDone ? <GroupedList inset={ROW_INSET}>{done.map(row)}</GroupedList> : null}
            </section>
          ) : null}
        </>
      )}

      {editing ? (
        <TaskSheet
          key={editing.task?.id ?? "new"}
          task={editing.task}
          courses={courses}
          defaultCourseId={defaultCourseId}
          onDone={closeEditor}
          onSaved={(result) => {
            if (!editing.task && result.id) setFlashId(result.id);
            if (result.message) toast({ message: result.message });
          }}
          onDelete={remove}
        />
      ) : null}
    </>
  );
}

function Summary({ tasks, today }: { tasks: TaskRow[]; today: string }) {
  const open = tasks.filter((task) => !task.done);
  if (open.length === 0) return <span>{tasks.length > 0 ? `All caught up · ${tasks.length} done` : "No tasks yet"}</span>;
  const overdue = open.filter((task) => bucketOf(task.dueDate, today) === "overdue").length;
  const dueToday = open.filter((task) => task.dueDate === today).length;
  const week = open.filter((task) => task.dueDate && daysBetween(today, task.dueDate) >= 1 && daysBetween(today, task.dueDate) <= 7).length;
  const parts = [
    overdue ? <span key="o" className="font-semibold text-bad">{overdue} overdue</span> : null,
    dueToday ? <span key="t" className="font-semibold text-orange">{dueToday} due today</span> : null,
    week ? <span key="w">{week} this week</span> : null,
    <span key="n">{plural(open.length, "open task")}</span>,
  ].filter(Boolean);
  return (
    <>
      {parts.map((part, index) => (
        <span key={index} className="contents">
          {index > 0 ? <span aria-hidden>·</span> : null}
          {part}
        </span>
      ))}
    </>
  );
}

function FilterChip({
  active,
  onClick,
  label,
  color,
  count,
  overdue,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  color?: string;
  count: number;
  overdue: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`flex h-[34px] max-w-full items-center gap-[7px] rounded-full px-[13px] text-[14px] font-semibold transition-[background-color,color,scale] duration-150 ease-[var(--ease-out)] active:scale-[0.97] ${
        active ? "bg-ink text-bg" : "bg-elev shadow-[var(--shadow-card)]"
      }`}
    >
      {color ? <CourseDot color={color} size={9} /> : null}
      <span className="min-w-0 truncate">{label}</span>
      <span className={`tnum font-medium ${overdue ? "font-bold text-bad" : active ? "opacity-70" : "text-dim"}`}>{count}</span>
    </button>
  );
}
