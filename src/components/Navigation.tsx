"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Layers, ListChecks, Plus, SlidersHorizontal } from "lucide-react";
import { CourseDot, Kbd } from "@/components/ui";
import type { SidebarCourse } from "@/lib/data";
import { ALL, useCourseFilter } from "@/lib/useCourseFilter";

const TABS = [
  { href: "/", label: "Tasks", icon: ListChecks },
  { href: "/courses", label: "Courses", icon: BookOpen },
  { href: "/settings", label: "Settings", icon: SlidersHorizontal },
] as const;

const isActive = (href: string, pathname: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

export function TabBar() {
  const pathname = usePathname();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t-[0.5px] border-line bg-bar backdrop-blur-2xl backdrop-saturate-150 lg:hidden"
      style={{ paddingBottom: "var(--safe-bottom)" }}
    >
      <ul className="mx-auto flex h-[var(--tabbar-h)] max-w-lg">
        {TABS.map((tab) => {
          const active = isActive(tab.href, pathname);
          const Icon = tab.icon;
          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                prefetch
                aria-current={active ? "page" : undefined}
                className={`group flex h-full flex-col items-center justify-center gap-[3px] text-[11px] font-medium tracking-normal transition-colors duration-200 ${
                  active ? "text-accent" : "text-dim active:text-ink"
                }`}
              >
                <Icon
                  className="h-6 w-6 transition-transform duration-150 ease-[var(--ease-out)] group-active:scale-90"
                  strokeWidth={active ? 2.25 : 1.75}
                />
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

const itemClass = (active: boolean) =>
  `flex h-9 w-full items-center gap-2.5 rounded-[9px] px-2.5 text-left text-[14.5px] transition-[background-color,scale] duration-150 active:scale-[0.98] ${
    active ? "bg-elev font-semibold shadow-[var(--shadow-card)]" : "hover:bg-fill"
  }`;

export function Sidebar({ courses }: { courses: SidebarCourse[] }) {
  const pathname = usePathname();
  const [filter, select] = useCourseFilter();
  const onTasks = pathname === "/";
  const open = courses.reduce((sum, course) => sum + course.open, 0);
  const overdue = courses.some((course) => course.overdue > 0);

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[var(--sidebar-w)] flex-col gap-0.5 overflow-y-auto border-r-[0.5px] border-line bg-side px-3 pb-4 pt-6 lg:flex">
      <div className="flex items-center gap-2.5 px-2.5 pb-5">
        <Image src="/icon.svg" alt="" width={30} height={30} className="rounded-[8px]" priority />
        <span className="text-[17px] font-bold tracking-[-0.02em]">Termly</span>
      </div>

      <button type="button" onClick={() => select(ALL)} aria-current={onTasks && filter === ALL ? "page" : undefined} className={itemClass(onTasks && filter === ALL)} title="All courses (0)">
        <Layers className="h-[17px] w-[17px] text-dim" />
        <span className="min-w-0 flex-1 truncate">All courses</span>
        <span className={`tnum text-[13px] ${overdue ? "font-semibold text-bad" : "text-dim"}`}>{open || ""}</span>
      </button>

      <p className="px-2.5 pb-1.5 pt-4 text-[12px] font-semibold text-dim">This semester</p>
      {courses.map((course, index) => {
        const active = onTasks && filter === course.id;
        return (
          <button
            key={course.id}
            type="button"
            onClick={() => select(course.id)}
            aria-current={active ? "page" : undefined}
            className={itemClass(active)}
            title={index < 9 ? `${course.name} (${index + 1})` : course.name}
          >
            <CourseDot color={course.color} />
            <span className="min-w-0 flex-1 truncate">{course.name}</span>
            <span className={`tnum text-[13px] ${course.overdue ? "font-semibold text-bad" : "text-dim"}`}>{course.open || ""}</span>
          </button>
        );
      })}
      <Link href="/courses?new=1" className={`${itemClass(false)} text-dim`}>
        <Plus className="h-[17px] w-[17px]" />
        Add course
      </Link>

      <p className="px-2.5 pb-1.5 pt-4 text-[12px] font-semibold text-dim">Manage</p>
      {TABS.slice(1).map((tab) => {
        const Icon = tab.icon;
        const active = isActive(tab.href, pathname);
        return (
          <Link key={tab.href} href={tab.href} prefetch aria-current={active ? "page" : undefined} className={itemClass(active)}>
            <Icon className="h-[17px] w-[17px] text-dim" />
            {tab.label}
          </Link>
        );
      })}

      <p className="mt-auto flex items-center gap-1.5 px-2.5 pt-4 text-[12px] text-dim">
        Press <Kbd>?</Kbd> for shortcuts
      </p>
    </aside>
  );
}
