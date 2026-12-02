import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Termly",
    short_name: "Termly",
    description: "To-dos for every course you're taking — what's due, and what's done.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f2f3f6",
    theme_color: "#f2f3f6",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
