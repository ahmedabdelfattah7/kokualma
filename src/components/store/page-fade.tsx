"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** Fades each new page in gently, so moving between pages does not look like a jump. */
export function PageFade({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const content = useRef<HTMLDivElement>(null);
  const shown = useRef(pathname);

  useEffect(() => {
    // Not on the first load: the page is already visible.
    if (shown.current === pathname) return;
    shown.current = pathname;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Opacity only: a transform here would break sticky and fixed elements inside.
    content.current?.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 550,
      easing: "cubic-bezier(0.33, 1, 0.68, 1)",
    });
  }, [pathname]);

  return (
    <div
      ref={content}
      className="flex-1 ps-[env(safe-area-inset-left)] pe-[env(safe-area-inset-right)]"
    >
      {children}
    </div>
  );
}
