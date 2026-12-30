"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import useSWR from "swr";
import {
  FileText,
  FileSignature,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Package,
  Plus,
  Settings,
  Users,
  Wallet,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { Modal } from "@/components/ui/overlay";
import { fetcher, api } from "@/lib/client/api";
import type { SessionUser } from "@/lib/client/types";
import { cn } from "@/lib/cn";
import { isDemoEmail } from "@/lib/demo-email";
import { supportLink } from "@/lib/support";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/invoices", label: "Invoices", icon: FileText },
  { href: "/estimates", label: "Estimates", icon: FileSignature },
  { href: "/payments", label: "Payments", icon: Wallet },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/products", label: "Products & services", icon: Package },
  { href: "/settings", label: "Settings", icon: Settings },
];

const support = supportLink();
const HELP = { href: support.href, ...(support.whatsapp ? { target: "_blank", rel: "noopener noreferrer" } : {}) };
const HELP_LABEL = support.whatsapp ? "Stuck? WhatsApp us" : "Stuck? Email us";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { data } = useSWR<{ user: SessionUser }>("/api/auth/session", fetcher);
  const [moreOpen, setMoreOpen] = useState(false);
  const user = data?.user;

  async function signOut(to = "/login") {
    await api("/api/auth/logout", { method: "POST" });
    // A full load, so nothing of this account stays in memory for the next one.
    window.location.assign(to);
  }

  return (
    <div className="min-h-dvh lg:pl-64">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-white lg:flex">
        <div className="px-5 pt-5 pb-6">
          <Link href="/dashboard" aria-label="InvoiceFlow dashboard">
            <Logo />
          </Link>
        </div>
        <div className="px-3">
          <Link
            href="/invoices/new"
            className="mb-5 flex h-10 items-center justify-center gap-2 rounded-field bg-brand-600 text-sm font-semibold text-white hover:bg-brand-700"
          >
            <Plus className="size-4" /> New invoice
          </Link>
        </div>
        <nav className="flex-1 space-y-0.5 px-3" aria-label="Main">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex items-center gap-3 rounded-field px-3 py-2 text-sm font-medium transition-colors",
                  active ? "bg-brand-50 text-brand-700" : "text-ink-soft hover:bg-paper hover:text-ink",
                )}
              >
                {active && <span className="absolute inset-y-1.5 -left-3 w-1 rounded-r bg-brand-600" aria-hidden />}
                <Icon className="size-[1.1rem]" aria-hidden />
                {label}
              </Link>
            );
          })}
        </nav>
        <a {...HELP} className="mx-3 mb-3 flex items-center gap-3 rounded-field px-3 py-2 text-sm font-medium text-ink-soft hover:bg-paper hover:text-ink">
          <LifeBuoy className="size-[1.1rem]" aria-hidden />
          {HELP_LABEL}
        </a>
        <div className="border-t border-line p-3">
          <div className="flex items-center gap-3 rounded-field px-2 py-2">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-white">
              {user ? initials(user.name) : ""}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{user?.name ?? " "}</p>
              <p className="truncate text-xs text-ink-faint">{user?.email ?? " "}</p>
            </div>
            <button onClick={() => signOut()} className="rounded-md p-1.5 text-ink-faint hover:bg-ink/5 hover:text-ink" aria-label="Sign out" title="Sign out">
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-white/95 px-4 backdrop-blur lg:hidden">
        <Link href="/dashboard" aria-label="Dashboard">
          <Logo />
        </Link>
        <span className="grid size-8 place-items-center rounded-full bg-ink text-[0.7rem] font-bold text-white" aria-hidden>
          {user ? initials(user.name) : ""}
        </span>
      </header>

      <main className="mx-auto w-full max-w-[1400px] px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pt-8 lg:pb-12">
        {isDemoEmail(user?.email) && (
          <p role="note" className="mb-5 rounded-panel bg-due-soft px-4 py-3 text-sm text-due">
            This is a demo with made-up data. It is deleted after a day, so don&apos;t keep real bills here.{" "}
            <button onClick={() => signOut("/register")} className="font-semibold underline">
              Create your own account
            </button>
          </p>
        )}
        {children}
      </main>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {[NAV[0], NAV[1]].map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={cn("flex flex-col items-center gap-0.5 py-2 text-[0.6875rem] font-medium", isActive(pathname, href) ? "text-brand-600" : "text-ink-faint")}>
            <Icon className="size-5" aria-hidden />
            {label}
          </Link>
        ))}
        <div className="flex items-start justify-center">
          <Link href="/invoices/new" aria-label="New invoice" className="-mt-5 grid size-14 place-items-center rounded-full bg-brand-600 text-white shadow-lg ring-4 ring-white">
            <Plus className="size-6" />
          </Link>
        </div>
        <Link href="/customers" className={cn("flex flex-col items-center gap-0.5 py-2 text-[0.6875rem] font-medium", isActive(pathname, "/customers") ? "text-brand-600" : "text-ink-faint")}>
          <Users className="size-5" aria-hidden />
          Customers
        </Link>
        <button onClick={() => setMoreOpen(true)} className="flex flex-col items-center gap-0.5 py-2 text-[0.6875rem] font-medium text-ink-faint">
          <Menu className="size-5" aria-hidden />
          More
        </button>
      </nav>

      <Modal open={moreOpen} onClose={() => setMoreOpen(false)} title="More" size="sm">
        <div className="-mx-2 -my-2 grid gap-1">
          {NAV.slice(2).map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} onClick={() => setMoreOpen(false)} className="flex items-center gap-3 rounded-field px-3 py-3 text-[0.9375rem] font-medium hover:bg-paper">
              <Icon className="size-5 text-ink-soft" aria-hidden />
              {label}
            </Link>
          ))}
          <a {...HELP} className="flex items-center gap-3 rounded-field px-3 py-3 text-[0.9375rem] font-medium hover:bg-paper">
            <LifeBuoy className="size-5 text-ink-soft" aria-hidden />
            {HELP_LABEL}
          </a>
          <button onClick={() => signOut()} className="flex items-center gap-3 rounded-field px-3 py-3 text-left text-[0.9375rem] font-medium text-late hover:bg-late-soft">
            <LogOut className="size-5" aria-hidden />
            Sign out
          </button>
        </div>
      </Modal>
    </div>
  );
}
