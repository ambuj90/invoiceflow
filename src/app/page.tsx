import Link from "next/link";
import { Check, FileOutput, Link2, Percent, Wallet } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { CONTACT_EMAIL } from "@/lib/site";
import { ButtonLink } from "@/components/ui/button";
import { DocumentPreview } from "@/features/documents/DocumentPreview";
import { DemoButton } from "@/features/marketing/DemoButton";
import { sampleInvoiceView } from "@/features/marketing/sampleInvoice";

const FEATURES = [
  {
    icon: Percent,
    title: "Taxes the way your country does them",
    body: "GST split into CGST and SGST, IGST for interstate, VAT, or rates you define. Each line can carry its own.",
  },
  {
    icon: Link2,
    title: "Send on WhatsApp, see when it's opened",
    body: "Every invoice gets a private link with a PDF download. Share it on WhatsApp or email. The status changes to Viewed when your customer opens it.",
  },
  {
    icon: Wallet,
    title: "Payments that update the balance",
    body: "Record UPI, bank transfer, cash or cheque. Part payments, balances and overdue status update on their own.",
  },
  {
    icon: FileOutput,
    title: "Estimates that turn into invoices",
    body: "Quote first. When the customer agrees, convert the estimate into a draft invoice with one click.",
  },
];

export default function Home() {
  return (
    <div className="min-h-dvh overflow-x-clip bg-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <nav className="flex items-center gap-2">
          <Link href="/login" className="px-3 py-2 text-sm font-semibold text-ink-soft hover:text-ink">
            Sign in
          </Link>
          <ButtonLink href="/register" size="sm">
            Start free
          </ButtonLink>
        </nav>
      </header>

      <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-5 pt-8 pb-20 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:pt-14">
        <div>
          <h1 className="max-w-xl text-[2.6rem] leading-[1.05] font-semibold tracking-tight sm:text-6xl">Send the invoice. Get paid. Know where every rupee stands.</h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-soft">
            InvoiceFlow is invoicing for freelancers and small businesses: GST-ready invoices and estimates, a share link for every bill, and a clear view of what&apos;s been paid and what&apos;s late.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/register" size="lg">
              Create your first invoice
            </ButtonLink>
            <DemoButton />
          </div>
          <ul className="mt-8 space-y-2 text-sm text-ink-soft">
            {["Five invoice designs, each with your colour and logo", "INR, USD, EUR, GBP, AUD, CAD and more", "Vector PDFs that print cleanly, across as many pages as you need"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <Check className="size-4 text-brand-600" /> {t}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative min-w-0">
          <div className="absolute -inset-6 -z-0 rounded-[28px] bg-brand-50" aria-hidden />
          <div className="relative origin-top lg:rotate-[1.2deg]">
            <div className="overflow-hidden rounded-md">
              <div className="w-[794px] origin-top-left scale-[0.42] sm:scale-[0.62] lg:scale-[0.64]" style={{ marginBottom: "calc(-1 * 794px * 1.414 * 0.36)" }}>
                <DocumentPreview view={sampleInvoiceView} />
              </div>
            </div>
            <div className="absolute -bottom-5 -left-3 flex items-center gap-3 rounded-panel bg-ink px-4 py-3 text-white shadow-xl sm:-left-8">
              <span className="size-2.5 rounded-full bg-brand-200" />
              <div>
                <p className="text-xs text-white/70">Paid ₹50,000.00 by UPI</p>
                <p className="num text-sm font-semibold">{sampleInvoiceView.balance?.value} left to collect</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-paper">
        <div className="mx-auto grid max-w-6xl gap-x-12 gap-y-10 px-5 py-16 sm:px-8 md:grid-cols-2">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="flex gap-4">
              <Icon className="mt-1 size-6 shrink-0 text-brand-600" aria-hidden />
              <div>
                <h2 className="text-lg font-semibold">{title}</h2>
                <p className="mt-1 max-w-md leading-relaxed text-ink-soft">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-ink-faint sm:px-8">
        <Logo />
        <p>All names and figures shown are fictional.</p>
        <nav className="flex gap-4" aria-label="Legal">
          <Link href="/privacy" className="hover:text-ink">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-ink">
            Terms
          </Link>
          <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-ink">
            Contact
          </a>
        </nav>
      </footer>
    </div>
  );
}
