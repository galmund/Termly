import { TasksView } from "@/components/TasksView";
import { getCourses, getServerToday, getTasks } from "@/lib/data";

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const [courses, tasks, today, params] = await Promise.all([getCourses(), getTasks(), getServerToday(), searchParams]);
  const taskId = typeof params.task === "string" ? params.task : undefined;
  return (
    <TasksView
      key={taskId ?? "list"}
      courses={courses}
      tasks={tasks}
      serverToday={today}
      initialTaskId={taskId}
      focusAdd={params.add === "1"}
    />
  );
}
