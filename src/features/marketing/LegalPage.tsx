import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { CONTACT_EMAIL } from "@/lib/site";

export interface LegalSection {
  title: string;
  body: string[];
}

export function LegalPage({ title, updated, intro, sections }: { title: string; updated: string; intro: string; sections: LegalSection[] }) {
  return (
    <div className="min-h-dvh bg-white">
      <header className="mx-auto max-w-3xl px-5 py-6 sm:px-8">
        <Link href="/" aria-label="InvoiceFlow home">
          <Logo />
        </Link>
      </header>
      <main className="mx-auto max-w-3xl px-5 pt-6 pb-20 sm:px-8">
        <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-ink-faint">Last updated {updated}</p>
        <p className="mt-6 leading-relaxed text-ink-soft">{intro}</p>
        {sections.map((s) => (
          <section key={s.title} className="mt-8">
            <h2 className="text-xl font-semibold">{s.title}</h2>
            {s.body.map((p) => (
              <p key={p} className="mt-2 leading-relaxed text-ink-soft">
                {p}
              </p>
            ))}
          </section>
        ))}
        <section className="mt-8">
          <h2 className="text-xl font-semibold">Contact</h2>
          <p className="mt-2 leading-relaxed text-ink-soft">
            InvoiceFlow is run by Ambuj Sharma. Write to{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-brand-600 underline">
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        </section>
      </main>
    </div>
  );
}
