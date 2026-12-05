"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { MoreHorizontal, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export interface MenuItem {
  label: string;
  icon?: LucideIcon;
  onSelect: () => void;
  danger?: boolean;
  hidden?: boolean;
}

/** Small actions menu ("⋯") for table rows and page headers. */
export function ActionMenu({ items, label = "More actions", trigger }: { items: MenuItem[]; label?: string; trigger?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const visible = items.filter((i) => !i.hidden);
  return (
    <div ref={root} className="relative" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={trigger ? undefined : "grid size-8 place-items-center rounded-md text-ink-faint hover:bg-ink/5 hover:text-ink"}
      >
        {trigger ?? <MoreHorizontal className="size-4" />}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-30 mt-1 min-w-48 animate-fade-in rounded-panel border border-line bg-white p-1 shadow-xl">
          {visible.map((item) => (
            <button
              key={item.label}
              role="menuitem"
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm",
                item.danger ? "text-late hover:bg-late-soft" : "text-ink hover:bg-paper",
              )}
            >
              {item.icon && <item.icon className="size-4 opacity-70" aria-hidden />}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
