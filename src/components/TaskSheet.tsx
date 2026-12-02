"use client";

import { saveTask, type ActionResult } from "@/app/actions";
import { ChoiceChips, DangerButton, InputRow, NotesField, Section, SelectRow, TextRow } from "@/components/form";
import { FormSheet } from "@/components/Sheet";
import { KIND_LABEL, TASK_KINDS, type TaskKind } from "@/lib/labels";
import type { CourseRow, TaskRow } from "@/lib/data";

export function TaskSheet({
  task,
  courses,
  defaultCourseId,
  onDone,
  onSaved,
  onDelete,
}: {
  task?: TaskRow;
  courses: CourseRow[];
  defaultCourseId: string;
  onDone: () => void;
  onSaved: (result: Extract<ActionResult, { ok: true }>) => void;
  onDelete: (task: TaskRow) => void;
}) {
  const options = courses
    .filter((course) => !course.archived || course.id === task?.courseId)
    .map((course) => [course.id, course.code ? `${course.name} · ${course.code}` : course.name] as const);

  return (
    <FormSheet
      title={task ? "Edit Task" : "New Task"}
      submitLabel={task ? "Save" : "Add"}
      action={saveTask}
      onDone={onDone}
      onSaved={onSaved}
      footer={
        task
          ? (close) => (
              <DangerButton
                onClick={() => {
                  close();
                  onDelete(task);
                }}
              >
                Delete Task
              </DangerButton>
            )
          : undefined
      }
    >
      {task ? <input type="hidden" name="id" value={task.id} /> : null}
      <Section>
        <TextRow name="title" placeholder="What needs doing?" defaultValue={task?.title} required autoFocus={!task} />
      </Section>
      <Section>
        <SelectRow label="Course" name="courseId" options={options} defaultValue={task?.courseId ?? defaultCourseId} />
        <InputRow label="Due" name="dueDate" type="date" defaultValue={task?.dueDate} />
        <InputRow label="Time" name="dueTime" type="time" defaultValue={task?.dueTime} placeholder="Optional" />
      </Section>
      <div>
        <p className="mb-2 px-4 text-[13px] font-semibold text-dim">Type</p>
        <ChoiceChips<TaskKind>
          name="kind"
          options={TASK_KINDS.map((kind) => [kind, KIND_LABEL[kind]] as const)}
          defaultValue={(task?.kind as TaskKind | undefined) ?? "ASSIGNMENT"}
        />
      </div>
      <NotesField name="notes" defaultValue={task?.notes} placeholder="Room, pages, submission link…" />
    </FormSheet>
  );
}
