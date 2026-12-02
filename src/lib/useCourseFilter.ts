"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export const ALL = "all";

export function useCourseFilter(): [string, (id: string) => void] {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const filter = params.get("course") ?? ALL;

  const select = useCallback(
    (id: string) => {
      const href = id === ALL ? "/" : `/?course=${encodeURIComponent(id)}`;
      if (pathname === "/") window.history.replaceState(null, "", href);
      else router.push(href);
    },
    [pathname, router]
  );

  return [filter, select];
}
