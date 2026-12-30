"use client";

import { useState } from "react";
import useSWR from "swr";
import { api, ClientError, fetcher } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { Checkbox, TextField } from "@/components/ui/field";
import { Panel } from "@/components/ui/misc";
import { useUi } from "@/components/ui/toast";
import { CONTACT_LABEL } from "@/lib/contact";

interface Contact {
  phone: string;
  contactOk: boolean;
}

/** Lets people change their mind about being contacted. */
export function ContactPanel() {
  const { data, mutate } = useSWR<Contact>("/api/account", fetcher);
  const { toast } = useUi();
  const [edit, setEdit] = useState<Contact | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  if (!data) return null;
  const value = edit ?? data;

  async function save() {
    setSaving(true);
    setError("");
    try {
      const saved = await api<Contact>("/api/account", { method: "PUT", body: value });
      await mutate(saved, { revalidate: false });
      setEdit(null);
      toast(saved.contactOk ? "Contact choice saved" : "Saved. We won't contact you, and your number is removed.");
    } catch (err) {
      if (err instanceof ClientError) setError(err.fields.phone ?? err.message);
      else setError("Couldn't save. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Panel className="mt-5 max-w-3xl p-5">
      <h2 className="text-base font-semibold">Help from us</h2>
      <p className="mt-0.5 mb-4 text-sm text-ink-soft">This is only between you and InvoiceFlow. It never appears on your invoices.</p>
      <Checkbox label={CONTACT_LABEL} checked={value.contactOk} onChange={(e) => setEdit({ ...value, contactOk: e.target.checked })} />
      {value.contactOk && (
        <TextField className="mt-4 max-w-xs" label="WhatsApp number" optional type="tel" autoComplete="tel" value={value.phone} error={error} onChange={(e) => setEdit({ ...value, phone: e.target.value })} />
      )}
      {error && !value.contactOk && (
        <p role="alert" className="mt-2 text-xs font-medium text-late">
          {error}
        </p>
      )}
      <div className="mt-4">
        <Button variant="secondary" onClick={save} loading={saving} disabled={!edit}>
          Save choice
        </Button>
      </div>
    </Panel>
  );
}
