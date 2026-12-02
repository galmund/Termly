"use client";

import { useState } from "react";
import { deleteCourse, saveCourse, setCourseArchived, type ActionResult } from "@/app/actions";
import { DangerButton, Section, SectionNote, SwatchField, TextRow } from "@/components/form";
import { FormSheet } from "@/components/Sheet";
import { safely, useToast } from "@/components/Toast";
import type { CourseRow } from "@/lib/data";
import { plural } from "@/lib/dates";
import { COURSE_COLORS } from "@/lib/labels";

export function CourseSheet({
  course,
  defaultColor,
  onDone,
  onSaved,
}: {
  course?: CourseRow;
  defaultColor: string;
  onDone: () => void;
  onSaved?: (result: Extract<ActionResult, { ok: true }>) => void;
}) {
  const toast = useToast();
  const [armed, setArmed] = useState(false);
  const taskCount = course?._count.tasks ?? 0;

  const archive = async (close: () => void) => {
    if (!course) return;
    const result = await safely(setCourseArchived(course.id, !course.archived));
    if (!result.ok) return toast({ message: result.error, tone: "bad" });
    close();
    toast({
      message: course.archived ? `Restored ${course.name}` : `Archived ${course.name}`,
      action: { label: "Undo", run: () => void safely(setCourseArchived(course.id, course.archived)) },
    });
  };

  const remove = async (close: () => void) => {
    if (!course) return;
    if (!armed) return setArmed(true);
    const result = await safely(deleteCourse(course.id));
    if (!result.ok) return toast({ message: result.error, tone: "bad" });
    close();
    toast({ message: result.message ?? "Course deleted" });
  };

  return (
    <FormSheet
      title={course ? "Edit Course" : "New Course"}
      submitLabel={course ? "Save" : "Add"}
      action={saveCourse}
      onDone={onDone}
      onSaved={(result) => {
        if (result.message) toast({ message: result.message });
        onSaved?.(result);
      }}
      footer={
        course
          ? (close) => (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => archive(close)}
                  className="pressable h-12 w-full rounded-[12px] bg-group text-[17px] text-accent"
                >
                  {course.archived ? "Restore Course" : "Archive Course"}
                </button>
                <SectionNote>Archive a course when the semester ends. Its tasks are kept and it comes back with Restore.</SectionNote>
                <DangerButton armed={armed} onClick={() => remove(close)}>
                  {armed
                    ? taskCount > 0
                      ? `Tap again to delete it and ${plural(taskCount, "task")}`
                      : "Tap again to delete"
                    : "Delete Course"}
                </DangerButton>
              </div>
            )
          : undefined
      }
    >
      {course ? <input type="hidden" name="id" value={course.id} /> : null}
      <Section>
        <TextRow name="name" placeholder="Course name — e.g. Linear Algebra" defaultValue={course?.name} required maxLength={80} autoFocus={!course} />
        <TextRow name="code" placeholder="Code — e.g. MATH 1102 (optional)" defaultValue={course?.code} maxLength={20} />
      </Section>
      <div>
        <p className="mb-2.5 px-4 text-[13px] font-semibold text-dim">Colour</p>
        <SwatchField name="color" options={COURSE_COLORS} defaultValue={course?.color ?? defaultColor} />
      </div>
    </FormSheet>
  );
}
