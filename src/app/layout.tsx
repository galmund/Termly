import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { DeviceSync } from "@/components/DeviceSync";
import { Sidebar, TabBar } from "@/components/Navigation";
import { QueueSync } from "@/components/QueueSync";
import { Shortcuts } from "@/components/Shortcuts";
import { ToastProvider } from "@/components/Toast";
import { getSidebarCourses, getThemeChoice, type SidebarCourse } from "@/lib/data";
import "./globals.css";

export const metadata: Metadata = {
  title: "Termly",
  description: "To-dos for every course you're taking — what's due, and what's done.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Termly",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
  },
};

const LIGHT_BAR = "#f2f3f6";
const DARK_BAR = "#0d1015";

export async function generateViewport(): Promise<Viewport> {
  const theme = await getThemeChoice();
  return {
    themeColor:
      theme === "auto"
        ? [
            { media: "(prefers-color-scheme: light)", color: LIGHT_BAR },
            { media: "(prefers-color-scheme: dark)", color: DARK_BAR },
          ]
        : theme === "light"
          ? LIGHT_BAR
          : DARK_BAR,
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [theme, courses] = await Promise.all([getThemeChoice(), getSidebarCourses().catch((): SidebarCourse[] => [])]);
  return (
    <html lang="en" data-theme={theme === "auto" ? undefined : theme}>
      <body className="min-h-dvh">
        <ToastProvider>
          <Suspense>
            <Sidebar courses={courses} />
            <Shortcuts courseIds={courses.map((course) => course.id)} />
          </Suspense>
          <div className="lg:pl-[var(--sidebar-w)]">
            <main className="mx-auto w-full max-w-xl px-4 lg:max-w-3xl lg:px-10">{children}</main>
          </div>
          <TabBar />
          <QueueSync />
        </ToastProvider>
        <DeviceSync />
      </body>
    </html>
  );
}
