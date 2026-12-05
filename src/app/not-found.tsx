import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <Logo className="mb-10" />
        <h1 className="text-3xl font-semibold">Page not found</h1>
        <p className="mt-2 text-ink-soft">The address may be mistyped, or the page was moved.</p>
        <Link href="/dashboard" className="mt-6 inline-block font-semibold text-brand-600 hover:underline">
          Go to the dashboard
        </Link>
      </div>
    </main>
  );
}
