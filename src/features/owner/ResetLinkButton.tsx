"use client";

import { useState } from "react";
import { KeyRound, MessageCircle } from "lucide-react";
import { api, ClientError } from "@/lib/client/api";

/** Two taps on purpose: the first makes the link, the second opens WhatsApp (browsers block a window opened after a wait). */
export function ResetLinkButton({ id, className }: { id: string; className: string }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function make() {
    setBusy(true);
    setError("");
    try {
      setUrl((await api<{ whatsapp: string }>("/api/owner/reset-link", { body: { id } })).whatsapp);
    } catch (err) {
      setError(err instanceof ClientError ? err.message : "फिर से कोशिश कीजिए");
    }
    setBusy(false);
  }

  if (url)
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className={`${className} border-brand-600 text-brand-700`}>
        <MessageCircle className="size-4" aria-hidden /> Link तैयार, WhatsApp पर भेजें
      </a>
    );
  return (
    <>
      <button type="button" onClick={make} disabled={busy} className={className}>
        <KeyRound className="size-4" aria-hidden /> {busy ? "बन रहा है…" : "नया password link"}
      </button>
      {error && (
        <span role="alert" className="text-xs font-medium text-late">
          {error}
        </span>
      )}
    </>
  );
}
