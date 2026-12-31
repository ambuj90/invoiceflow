import { Mail, MessageCircle } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import type { UserRow } from "@/lib/server/user-list";
import { whatsappUrl } from "@/lib/whatsapp";
import { OwnerLogout } from "./OwnerLogout";
import { ResetLinkButton } from "./ResetLinkButton";

const day = new Intl.DateTimeFormat("hi-IN-u-nu-latn", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const WEEK = 7 * 86_400_000;

const hello = (u: UserRow) => `नमस्ते ${u.name} जी, मैं InvoiceFlow से अम्बुज। आपने account बनाया, धन्यवाद। Bill बनाने में कहीं दिक्कत आई क्या?`;

export function UserList({ rows, total, openDemos, now }: { rows: UserRow[]; total: number; openDemos: number; now: number }) {
  const stats = [
    ["कुल account", total],
    ["इस हफ्ते नए", rows.filter((u) => now - u.joined.getTime() < WEEK).length],
    ["1+ bill बनाया", rows.filter((u) => u.bills > 0).length],
    ["2+ bill बनाए", rows.filter((u) => u.bills > 1).length],
    ["Demo अभी खुले", openDemos],
  ] as const;
  const button = "inline-flex h-10 items-center gap-1.5 rounded-field border border-line-strong bg-white px-3 text-sm font-semibold hover:bg-paper";

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">
      <div className="flex items-center justify-between">
        <Logo />
        <OwnerLogout />
      </div>
      <h1 className="mt-6 text-2xl font-semibold">Users की list</h1>
      <p className="mt-1 text-sm text-ink-soft">Message सिर्फ़ उन्हें भेजिए जिन्होंने हाँ की है। दूसरों के लिए button नहीं दिखता।</p>
      <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {stats.map(([label, n]) => (
          <div key={label} className="rounded-panel border border-line bg-white p-3">
            <dt className="text-xs text-ink-faint">{label}</dt>
            <dd className="num text-2xl font-semibold">{n}</dd>
          </div>
        ))}
      </dl>
      {rows.length === 0 ? (
        <p className="mt-6 rounded-panel border border-line bg-white p-6 text-sm text-ink-soft">अभी किसी ने account नहीं बनाया है।</p>
      ) : (
        <ul className="mt-5 space-y-3">
          {rows.map((u) => (
            <li key={u.id} className="rounded-panel border border-line bg-white p-4 sm:flex sm:items-center sm:gap-4">
              <div className="min-w-0 flex-1">
                <p className="font-semibold break-words">
                  {u.name} <span className="font-normal text-ink-soft">· {u.business}</span>
                </p>
                <p className="text-sm break-all text-ink-soft">
                  {u.email}
                  {u.phone && ` · ${u.phone}`}
                </p>
                <p className="mt-1 text-xs text-ink-faint">
                  आए: {day.format(u.joined)} · {u.bills ? `${u.bills} bill, आखिरी ${day.format(u.lastBill)}` : "अभी कोई bill नहीं"}
                </p>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 sm:mt-0">
                {!u.contactOk ? (
                  <span className="rounded-full bg-paper px-3 py-1 text-xs font-semibold text-ink-soft">संपर्क की हाँ नहीं</span>
                ) : (
                  <>
                    {u.phone && <ResetLinkButton id={u.id} className={button} />}
                    {u.phone && (
                      <a href={whatsappUrl(hello(u), u.phone)} target="_blank" rel="noopener noreferrer" className={button}>
                        <MessageCircle className="size-4" aria-hidden /> WhatsApp
                      </a>
                    )}
                    <a href={`mailto:${u.email}?subject=${encodeURIComponent("InvoiceFlow")}&body=${encodeURIComponent(hello(u))}`} className={button}>
                      <Mail className="size-4" aria-hidden /> Email
                    </a>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {total > rows.length && <p className="mt-4 text-sm text-ink-faint">सबसे नए {rows.length} दिख रहे हैं, कुल {total} हैं।</p>}
    </main>
  );
}
