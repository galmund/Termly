"use client";

import { useState, type RefObject } from "react";
import { CalendarDays, ChevronDown, Plus, Tag } from "lucide-react";
import { CourseDot, Kbd } from "@/components/ui";
import { dueLabel } from "@/lib/due";
import { KIND_LABEL } from "@/lib/labels";
import { parseQuickAdd, type QuickAdd as Parsed } from "@/lib/quickAdd";

type CourseOption = { id: string; name: string; code: string | null; color: string };

export function QuickAdd({
  courses,
  defaultCourseId,
  lockedCourseId,
  today,
  inputRef,
  onAdd,
}: {
  courses: CourseOption[];
  defaultCourseId: string;
  lockedCourseId: string | null;
  today: string;
  inputRef: RefObject<HTMLInputElement | null>;
  onAdd: (task: Parsed & { courseId: string }) => void;
}) {
  const [value, setValue] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const parsed = parseQuickAdd(value, today, courses);
  const pickedId = picked && courses.some((course) => course.id === picked) ? picked : null;
  const courseId = parsed.courseId ?? pickedId ?? lockedCourseId ?? defaultCourseId;
  const course = courses.find((item) => item.id === courseId);
  const due = parsed.dueDate ? dueLabel({ dueDate: parsed.dueDate, dueTime: parsed.dueTime }, today) : null;
  const typing = value.trim() !== "";

  return (
    <form
      autoComplete="off"
      onSubmit={(event) => {
        event.preventDefault();
        if (!parsed.title || !courseId) return;
        onAdd({ ...parsed, courseId });
        setValue("");
      }}
    >
      <div className="flex h-[52px] items-center gap-2.5 rounded-[14px] bg-elev pl-3.5 pr-2.5 shadow-[var(--shadow-card)] transition-shadow duration-150 focus-within:shadow-[0_0_0_2px_var(--color-accent),0_0_0_6px_var(--color-accent-soft)]">
        <Plus className="h-5 w-5 shrink-0 text-accent" strokeWidth={2.4} />
        <input
          ref={inputRef}
          id="quick-add"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              if (value) setValue("");
              else event.currentTarget.blur();
            }
          }}
          aria-label="New task"
          placeholder="Add a task — try “Problem set 7 fri”"
          enterKeyHint="done"
          maxLength={200}
          className="input h-full min-w-0 flex-1 text-[16px]"
        />
        <span className="hidden [@media(hover:hover)]:inline-block">
          <Kbd>N</Kbd>
        </span>
      </div>

      <div className="mt-2 flex min-h-7 flex-wrap items-center gap-1.5 px-0.5">
        <label className="relative inline-flex h-7 max-w-full items-center gap-1.5 rounded-full bg-fill pl-2.5 pr-7 text-[13px] font-semibold focus-within:shadow-[0_0_0_2px_var(--color-accent)]">
          {course ? <CourseDot color={course.color} size={9} /> : null}
          <span className="sr-only">Course</span>
          <select
            value={courseId}
            disabled={Boolean(parsed.courseId)}
            onChange={(event) => {
              setPicked(event.target.value);
              inputRef.current?.focus();
            }}
            className="max-w-[180px] cursor-pointer appearance-none truncate bg-transparent text-[13px] outline-none disabled:cursor-default"
          >
            {courses.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-dim" />
        </label>
        {due ? (
          <span className={`tnum inline-flex h-7 items-center gap-1.5 rounded-full bg-fill px-2.5 text-[13px] font-semibold ${due.tone === "bad" ? "text-bad" : ""}`}>
            <CalendarDays className="h-3.5 w-3.5 text-dim" />
            {due.text}
          </span>
        ) : null}
        {typing && parsed.kind !== "OTHER" ? (
          <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-fill px-2.5 text-[13px] font-semibold">
            <Tag className="h-3.5 w-3.5 text-dim" />
            {KIND_LABEL[parsed.kind]}
          </span>
        ) : null}
        <span className="ml-auto text-[12.5px] text-dim">
          {typing ? (
            <span className="inline-flex items-center gap-1.5">
              <Kbd>↵</Kbd> to add
            </span>
          ) : (
            <>
              Dates: <b className="font-semibold">fri</b>, <b className="font-semibold">tmrw</b>, <b className="font-semibold">12/9</b>
              <span className="hidden sm:inline">
                {" "}
                · course: <b className="font-semibold">#{(courses[0]?.code || courses[0]?.name || "cs").toLowerCase().replace(/\s/g, "")}</b>
              </span>
            </>
          )}
        </span>
      </div>
    </form>
  );
}
