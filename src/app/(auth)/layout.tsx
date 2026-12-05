import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

const SLIPS = [
  { no: "INV-0142", who: "Harbourline Logistics", amount: "₹1,18,000.00", state: "Paid", tone: "bg-brand-100 text-brand-700" },
  { no: "INV-0143", who: "Saffron Table Cafés", amount: "₹42,480.00", state: "Viewed", tone: "bg-info-soft text-info" },
  { no: "INV-0144", who: "Northgate Dental", amount: "₹27,140.00", state: "Due in 3 days", tone: "bg-due-soft text-due" },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(0,560px)]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Link href="/" className="self-start" aria-label="InvoiceFlow home">
          <Logo />
        </Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">{children}</div>
        <p className="text-xs text-ink-faint">© {new Date().getFullYear()} InvoiceFlow</p>
      </div>
      <aside className="relative hidden overflow-hidden bg-brand-700 lg:flex lg:flex-col lg:justify-center lg:px-14" aria-hidden>
        <svg className="absolute -right-24 -bottom-24 size-[520px] text-brand-600" viewBox="0 0 200 200" fill="none">
          <path d="M10 150c30-40 60 40 90 0s60-40 90 0" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
          <path d="M10 110c30-40 60 40 90 0s60-40 90 0" stroke="currentColor" strokeWidth="18" strokeLinecap="round" opacity=".6" />
        </svg>
        <p className="relative max-w-sm font-display text-3xl leading-tight font-semibold text-white">
          Every invoice you send, and exactly where its money is.
        </p>
        <div className="relative mt-10 space-y-3">
          {SLIPS.map((s, i) => (
            <div
              key={s.no}
              className="flex max-w-md items-center gap-4 rounded-panel bg-white px-5 py-4 shadow-xl"
              style={{ marginLeft: `${i * 28}px` }}
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-ink-faint">{s.no}</p>
                <p className="truncate text-sm font-semibold text-ink">{s.who}</p>
              </div>
              <div className="text-right">
                <p className="num text-sm font-semibold text-ink">{s.amount}</p>
                <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold ${s.tone}`}>{s.state}</span>
              </div>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
