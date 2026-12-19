"use client";

import { useEffect, useRef } from "react";
import { useCartUi } from "@/components/store/cart-ui";

/** Item count that pops (scale, 320ms) each time something is added. */
export function CartBadge({ count, className = "" }: { count: number; className?: string }) {
  const { pops } = useCartUi();
  const element = useRef<HTMLSpanElement>(null);
  const seen = useRef(pops);

  useEffect(() => {
    if (pops === seen.current) return;
    seen.current = pops;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    element.current?.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(1.4)", offset: 0.4 },
        { transform: "scale(1)" },
      ],
      { duration: 320, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  }, [pops]);

  return (
    <span ref={element} className={className}>
      {count}
    </span>
  );
}
