"use client";

import { Check, StickyNote } from "lucide-react";
import type { CSSProperties } from "react";
import { CourseDot } from "@/components/ui";
import { dueLabel, toneClass } from "@/lib/due";

export type ItemTask = {
  id: string;
  title: string;
  dueDate: string | null;
  dueTime: string | null;
  kind: string;
  notes: string | null;
};

export function TaskItem({
  task,
  done,
  course,
  showCourse,
  today,
  selected,
  flash,
  onToggle,
  onOpen,
}: {
  task: ItemTask;
  done: boolean;
  course: { name: string; code: string | null; color: string } | undefined;
  showCourse: boolean;
  today: string;
  selected: boolean;
  flash: boolean;
  onToggle: () => void;
  onOpen: () => void;
}) {
  const due = dueLabel({ ...task, done }, today);
  const hasMeta = (showCourse && course) || due || task.kind === "EXAM" || task.notes;

  return (
    <li
      data-task={task.id}
      className={`flex items-stretch ${selected ? "bg-accent-soft" : ""} ${flash ? "flash" : ""}`}
      style={{ "--c": course?.color } as CSSProperties}
    >
      <button
        type="button"
        aria-pressed={done}
        aria-label={`${done ? "Reopen" : "Complete"} “${task.title}”`}
        onClick={onToggle}
        className="flex shrink-0 items-start pl-4 pr-3 pt-[13px]"
      >
        <span className="check-ring">
          <Check className="h-3.5 w-3.5" strokeWidth={3.2} />
        </span>
      </button>
      <button type="button" onClick={onOpen} className="group min-w-0 flex-1 py-3 pr-4 text-left">
        <span
          className={`block text-[16px] leading-[1.32] [overflow-wrap:anywhere] transition-colors duration-150 ${
            done ? "text-dim line-through decoration-faint" : "[@media(hover:hover)]:group-hover:text-accent"
          }`}
        >
          {task.title}
        </span>
        {hasMeta ? (
          <span className="mt-[3px] flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[13px] text-dim">
            {showCourse && course ? (
              <span className="flex min-w-0 items-center gap-[5px]">
                <CourseDot color={course.color} size={8} />
                <span className="truncate">{course.code || course.name}</span>
              </span>
            ) : null}
            {due ? <span className={`tnum ${toneClass(due.tone)}`}>{due.text}</span> : null}
            {task.kind === "EXAM" ? (
              <span className="rounded-[6px] border border-faint px-[7px] py-px text-[11.5px] font-bold uppercase leading-4 tracking-[0.04em] text-ink">
                Exam
              </span>
            ) : null}
            {task.notes ? <StickyNote aria-label="Has notes" className="h-3.5 w-3.5" /> : null}
          </span>
        ) : null}
      </button>
    </li>
  );
}
