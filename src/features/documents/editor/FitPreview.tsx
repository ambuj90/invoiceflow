"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const PAGE_WIDTH = 794; // A4 at 96 dpi

/** Scales an A4-width document down to fit its container without reflowing it. */
export function FitPreview({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState<number>();

  useEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const update = () => {
      const s = Math.min(1, o.clientWidth / PAGE_WIDTH);
      setScale(s);
      setHeight(i.scrollHeight * s);
    };
    const ro = new ResizeObserver(update);
    ro.observe(o);
    ro.observe(i);
    update();
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={outer} className="w-full" style={{ height }}>
      <div ref={inner} style={{ width: PAGE_WIDTH, transform: `scale(${scale})`, transformOrigin: "top left" }}>
        {children}
      </div>
    </div>
  );
}
