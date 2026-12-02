import { Suspense } from "react";
import { Sidebar, TabBar } from "@/components/Navigation";
import { QueueSync } from "@/components/QueueSync";
import { Shortcuts } from "@/components/Shortcuts";
import { getSidebarCourses } from "@/lib/data";
import { requireUser } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  const courses = await getSidebarCourses();
  return (
    <>
      <Suspense>
        <Sidebar courses={courses} />
        <Shortcuts courseIds={courses.map((course) => course.id)} />
      </Suspense>
      <div className="lg:pl-[var(--sidebar-w)]">
        <main className="mx-auto w-full max-w-xl px-4 lg:max-w-3xl lg:px-10">{children}</main>
      </div>
      <TabBar />
      <QueueSync />
    </>
  );
}
