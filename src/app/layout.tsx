import type { Metadata, Viewport } from "next";
import { DeviceSync } from "@/components/DeviceSync";
import { ToastProvider } from "@/components/Toast";
import { getThemeChoice } from "@/lib/data";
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
  const theme = await getThemeChoice();
  return (
    <html lang="en" data-theme={theme === "auto" ? undefined : theme}>
      <body className="min-h-dvh">
        <ToastProvider>{children}</ToastProvider>
        <DeviceSync />
      </body>
    </html>
  );
}
