import { CoursesView } from "@/components/CoursesView";
import { getCourses, getServerToday, getTasks } from "@/lib/data";

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const [courses, tasks, today, params] = await Promise.all([getCourses(), getTasks(), getServerToday(), searchParams]);
  return <CoursesView courses={courses} tasks={tasks} serverToday={today} startNew={params.new === "1"} />;
}
