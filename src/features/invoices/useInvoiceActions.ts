"use client";

import { useRouter } from "next/navigation";
import { api, ClientError, openPdf } from "@/lib/client/api";
import { useUi } from "@/components/ui/toast";
import { whatsappUrl } from "@/lib/whatsapp";

interface Target {
  id: string;
  number: string;
  billTo?: { name?: string; email?: string; phone?: string };
}

/** Invoice actions shared by the list and the detail page. `refresh` reloads whatever data the caller shows. */
export function useInvoiceActions(refresh: () => void) {
  const router = useRouter();
  const { toast, confirm } = useUi();

  const fail = (err: unknown, fallback: string) => toast(err instanceof ClientError ? err.message : fallback, "error");

  return {
    async duplicate(inv: Target) {
      try {
        const copy = await api<{ id: string; number: string }>(`/api/invoices/${inv.id}/duplicate`, { method: "POST" });
        toast(`Duplicated as ${copy.number}`);
        router.push(`/invoices/${copy.id}/edit`);
      } catch (err) {
        fail(err, "Couldn't duplicate the invoice");
      }
    },

    async remove(inv: Target, after?: () => void) {
      const ok = await confirm({
        title: `Delete ${inv.number}?`,
        message: "The invoice, its line items and any payments recorded against it will be removed. This can't be undone.",
        confirmLabel: "Delete invoice",
        danger: true,
      });
      if (!ok) return;
      try {
        await api(`/api/invoices/${inv.id}`, { method: "DELETE" });
        toast(`${inv.number} deleted`);
        refresh();
        after?.();
      } catch (err) {
        fail(err, "Couldn't delete the invoice");
      }
    },

    async setStatus(inv: Target, status: "draft" | "sent" | "cancelled") {
      if (status === "cancelled") {
        const ok = await confirm({
          title: `Cancel ${inv.number}?`,
          message: "Cancelled invoices stay in your records but no longer count towards amounts owed. You can reopen it later.",
          confirmLabel: "Cancel invoice",
          danger: true,
        });
        if (!ok) return;
      }
      try {
        await api(`/api/invoices/${inv.id}/status`, { method: "PATCH", body: { status } });
        toast(status === "sent" ? `${inv.number} marked as sent` : status === "cancelled" ? `${inv.number} cancelled` : `${inv.number} moved back to draft`);
        refresh();
      } catch (err) {
        fail(err, "Couldn't update the status");
      }
    },

    /** Creates the share link, marks the invoice sent and opens the user's mail app with the link. */
    async send(inv: Target) {
      try {
        const { url } = await api<{ url: string }>(`/api/invoices/${inv.id}/send`, { method: "POST" });
        const subject = encodeURIComponent(`Invoice ${inv.number}`);
        const body = encodeURIComponent(`Hello ${inv.billTo?.name ?? ""},\n\nYou can view and download invoice ${inv.number} here:\n${url}\n\nThank you.`);
        await navigator.clipboard?.writeText(url).catch(() => undefined);
        toast(`${inv.number} marked as sent. Link copied to clipboard.`);
        window.location.href = `mailto:${inv.billTo?.email ?? ""}?subject=${subject}&body=${body}`;
        refresh();
      } catch (err) {
        fail(err, "Couldn't send the invoice");
      }
    },

    /** Creates the share link, marks the invoice sent and opens WhatsApp with a ready message. */
    async whatsapp(inv: Target) {
      // Opened before the request, or the browser treats it as a pop-up and blocks it.
      const tab = window.open("", "_blank");
      if (tab) tab.opener = null;
      try {
        const { url } = await api<{ url: string }>(`/api/invoices/${inv.id}/send`, { method: "POST" });
        const name = inv.billTo?.name ? ` ${inv.billTo.name}` : "";
        const link = whatsappUrl(`Hello${name}, here is invoice ${inv.number}. You can view it and download the PDF here:\n${url}`, inv.billTo?.phone);
        if (tab) tab.location.href = link;
        else window.location.href = link;
        toast(`${inv.number} marked as sent. Press send in WhatsApp.`);
        refresh();
      } catch (err) {
        tab?.close();
        fail(err, "Couldn't open WhatsApp");
      }
    },

    /** Copies the public link without changing the status. */
    async copyLink(inv: Target) {
      try {
        const { url } = await api<{ url: string }>(`/api/invoices/${inv.id}/send?mark=0`, { method: "POST" });
        await navigator.clipboard.writeText(url);
        toast("Share link copied");
        refresh();
      } catch (err) {
        fail(err, "Couldn't copy the link");
      }
    },

    download: (inv: Target) => openPdf(`/api/invoices/${inv.id}/pdf`, "download", `${inv.number}.pdf`).catch((e) => fail(e, "Couldn't download the PDF")),
    print: (inv: Target) => openPdf(`/api/invoices/${inv.id}/pdf`, "print").catch((e) => fail(e, "Couldn't open the print dialog")),
    preview: (inv: Target) => openPdf(`/api/invoices/${inv.id}/pdf`, "view"),
  };
}
