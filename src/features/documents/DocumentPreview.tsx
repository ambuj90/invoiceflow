import type { CSSProperties, ReactNode } from "react";
import { onColor, taxIdLine, tint, type DocumentView, type PartyView } from "@/lib/document-view";
import { cn } from "@/lib/cn";

const FONT_CLASS = { sans: "font-sans", serif: "font-[Georgia,'Times_New_Roman',serif]", mono: "font-mono" } as const;

function lines(p: PartyView, withAddress = true) {
  return [
    p.company && p.company !== p.name ? p.company : "",
    withAddress ? p.address : "",
    p.email,
    p.phone,
    p.website,
    p.taxId ? taxIdLine(p.taxId) : "",
    p.registrationNumber ? `Reg. no: ${p.registrationNumber}` : "",
  ].filter(Boolean) as string[];
}

/**
 * On-screen rendering of an invoice or estimate. Mirrors the PDF layouts in
 * lib/pdf/PdfDocument.tsx; both read the same DocumentView.
 */
export function DocumentPreview({ view, className }: { view: DocumentView; className?: string }) {
  const { layout, design } = view;
  const vars = {
    "--doc-accent": design.brandColor,
    "--doc-on": onColor(design.brandColor),
    "--doc-soft": tint(design.brandColor, 0.9),
    "--doc-mid": tint(design.brandColor, 0.65),
  } as CSSProperties;
  const sidebar = layout.header === "sidebar";

  const logo = view.logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={view.logo} alt="" className="max-h-14 max-w-[150px] object-contain" />
  ) : null;

  const meta = (align: "left" | "right", onAccent = false) => (
    <dl className={cn("mt-2 grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5 text-[11px]", align === "right" ? "justify-end text-right" : "")}>
      {view.meta.map((m) => (
        <div key={m.label} className="contents">
          <dt className={onAccent ? "text-(--doc-mid)" : "text-gray-500"}>{m.label}</dt>
          <dd className={cn("font-semibold", onAccent ? "text-(--doc-on)" : "text-gray-900")}>{m.value}</dd>
        </div>
      ))}
    </dl>
  );

  const from = (align: "left" | "right" | "center" = "left", onAccent = false) => (
    <div className={cn(align === "right" && "text-right", align === "center" && "text-center")}>
      <p className={cn("text-[15px] font-bold", onAccent ? "text-(--doc-on)" : "text-gray-900")}>{view.from.name || "Your business"}</p>
      {lines(view.from).map((l, i) => (
        <p key={i} className={cn("text-[11px] whitespace-pre-line", onAccent ? "text-(--doc-mid)" : "text-gray-500")}>
          {l}
        </p>
      ))}
    </div>
  );

  let header: ReactNode;
  switch (layout.header) {
    case "band":
      header = (
        <div className="-mx-10 -mt-10 mb-7 flex justify-between gap-6 bg-(--doc-accent) px-10 pt-9 pb-6">
          <div>
            <p className="text-[30px] leading-none font-bold tracking-wide text-(--doc-on) uppercase">{view.title}</p>
            {meta("left", true)}
          </div>
          <div className="flex max-w-[55%] flex-col items-end gap-2">
            {logo && <div className="rounded bg-white p-1.5">{logo}</div>}
            {from("right", true)}
          </div>
        </div>
      );
      break;
    case "centered":
      header = (
        <div className="mb-6 flex flex-col items-center text-center">
          {logo && <div className="mb-2">{logo}</div>}
          <p className="text-[18px] font-bold text-(--doc-accent)">{view.from.name || "Your business"}</p>
          <p className="mt-0.5 text-[11px] text-gray-500">
            {[view.from.address?.replace(/\n/g, ", "), view.from.email, view.from.phone, view.from.website].filter(Boolean).join("  ·  ")}
          </p>
          {(view.from.taxId || view.from.registrationNumber) && (
            <p className="text-[11px] text-gray-500">
              {[view.from.taxId && taxIdLine(view.from.taxId), view.from.registrationNumber && `Reg. no: ${view.from.registrationNumber}`].filter(Boolean).join("  ·  ")}
            </p>
          )}
          <div className="mt-4 h-0.5 self-stretch bg-(--doc-accent)" />
          <div className="mt-4 flex w-full items-start justify-between text-left">
            <p className="text-[24px] font-bold tracking-[0.15em] uppercase">{view.title}</p>
            {meta("right")}
          </div>
        </div>
      );
      break;
    case "sidebar":
      header = (
        <div className="mb-6 flex justify-between gap-6 rounded-md bg-(--doc-soft) p-5">
          <div className="space-y-2">
            {logo}
            {from()}
          </div>
          <div className="text-right">
            <p className="text-[26px] font-bold text-(--doc-accent)">{view.title}</p>
            {meta("right")}
          </div>
        </div>
      );
      break;
    case "rule":
      header = (
        <div className="mb-7">
          <div className="flex items-start justify-between gap-6">
            <div>
              {logo && <div className="mb-3">{logo}</div>}
              <p className="text-[11px] tracking-[0.3em] text-gray-500 uppercase">{view.title}</p>
              <p className="text-[22px] font-bold">{view.number || "—"}</p>
            </div>
            {from("right")}
          </div>
          <div className="mt-4 h-1 w-16 bg-(--doc-accent)" />
          <div className="mt-4 flex flex-wrap gap-x-8 gap-y-2">
            {view.meta.slice(1).map((m) => (
              <div key={m.label}>
                <p className="text-[10px] tracking-wider text-gray-500 uppercase">{m.label}</p>
                <p className="text-[12px] font-semibold">{m.value}</p>
              </div>
            ))}
          </div>
        </div>
      );
      break;
    default:
      header = (
        <div className="mb-7 flex justify-between gap-6 border-b border-(--doc-accent) pb-5">
          <div className="space-y-2">
            {logo}
            {from()}
          </div>
          <div className="text-right">
            <p className="text-[28px] leading-none font-bold text-(--doc-accent)">{view.title}</p>
            {meta("right")}
          </div>
        </div>
      );
  }

  const cards = layout.parties === "cards";
  const party = (title: string, p: PartyView | null, address?: string) => (
    <div className={cn("flex-1", cards && "rounded bg-(--doc-soft) p-3")}>
      <p className={cn("mb-1 text-[10px] font-semibold tracking-wider uppercase", cards ? "text-(--doc-accent)" : "text-gray-500")}>{title}</p>
      {p && <p className="text-[13px] font-bold">{p.name || "Customer"}</p>}
      {p?.company && p.company !== p.name && <p className="text-[11px] font-semibold text-gray-800">{p.company}</p>}
      {address && <p className="text-[11px] whitespace-pre-line text-gray-700">{address}</p>}
      {p &&
        lines({ ...p, company: "" }, false).map((l, i) => (
          <p key={i} className="text-[11px] text-gray-500">
            {l}
          </p>
        ))}
    </div>
  );

  const t = layout.table;
  const headCls = cn(
    "px-1.5 py-2 text-[9.5px] font-bold tracking-wider uppercase",
    t === "filled-head" ? "bg-(--doc-accent) text-(--doc-on)" : t === "striped" ? "bg-(--doc-soft) text-(--doc-accent)" : t === "boxed" ? "border border-gray-200 bg-gray-50 text-gray-500" : "text-gray-500",
    (t === "lined" || t === "plain") && (t === "lined" ? "border-b-2 border-(--doc-accent)" : "border-b-2 border-gray-900"),
  );
  const cellCls = (i: number) =>
    cn(
      "px-1.5 py-2 align-top text-[11.5px]",
      (t === "lined" || t === "filled-head") && "border-b border-gray-200",
      t === "boxed" && "border border-gray-200",
      t === "striped" && i % 2 === 1 && "bg-gray-50",
    );

  const totalLabel = view.kind === "invoice" ? "Total due" : "Estimate total";
  const grand =
    layout.total === "bar" ? (
      <div className="mt-2 flex justify-between rounded-sm bg-(--doc-accent) px-3 py-2 font-bold text-(--doc-on)">
        <span>{totalLabel}</span>
        <span className="num text-[15px]">{view.grandTotal}</span>
      </div>
    ) : layout.total === "boxed" ? (
      <div className="mt-2 flex justify-between border-[1.5px] border-(--doc-accent) px-3 py-2 font-bold">
        <span className="text-(--doc-accent)">{totalLabel}</span>
        <span className="num text-[15px]">{view.grandTotal}</span>
      </div>
    ) : layout.total === "underline" ? (
      <div className="mt-1 flex justify-between border-t border-gray-900 border-b-4 border-b-(--doc-accent) py-2 font-bold">
        <span>{totalLabel}</span>
        <span className="num text-[15px]">{view.grandTotal}</span>
      </div>
    ) : (
      <div className="mt-3 text-right">
        <p className="text-[10px] tracking-wider text-gray-500 uppercase">{totalLabel}</p>
        <p className="num text-[28px] leading-tight font-bold text-(--doc-accent)">{view.grandTotal}</p>
      </div>
    );

  const block = (title: string, body: string) =>
    body ? (
      <div className="mt-5 break-inside-avoid">
        <p className="mb-1 text-[10px] font-semibold tracking-wider text-(--doc-accent) uppercase">{title}</p>
        <p className="text-[11px] whitespace-pre-line text-gray-700">{body}</p>
      </div>
    ) : null;

  return (
    <article
      style={vars}
      className={cn(
        "relative mx-auto w-full max-w-[794px] bg-white p-10 text-gray-900 shadow-[0_1px_3px_rgba(20,33,61,0.08),0_12px_32px_-12px_rgba(20,33,61,0.18)]",
        sidebar && "pl-14",
        FONT_CLASS[design.font],
        className,
      )}
      aria-label={`${view.title} preview`}
    >
      {sidebar && <div className="absolute inset-y-0 left-0 w-4 bg-(--doc-accent)" aria-hidden />}
      {header}
      <div className={cn("mb-6 flex gap-4", layout.parties === "stacked" && "flex-col gap-3")}>
        {party(view.kind === "invoice" ? "Bill to" : "Prepared for", view.billTo, view.billTo.address)}
        {view.shipTo ? party("Ship to", null, view.shipTo) : layout.parties !== "stacked" ? <div className="flex-1" /> : null}
      </div>

      <div className="-mx-1 overflow-x-auto">
        <table className="w-full min-w-[460px] border-collapse">
          <thead>
            <tr>
              <th className={cn(headCls, "w-6 text-left")}>#</th>
              <th className={cn(headCls, "text-left")}>Item</th>
              <th className={cn(headCls, "text-right")}>Qty</th>
              <th className={cn(headCls, "text-right")}>Rate</th>
              {view.columns.discount && <th className={cn(headCls, "text-right")}>Disc.</th>}
              {view.showLineTax && <th className={cn(headCls, "text-right")}>Tax</th>}
              <th className={cn(headCls, "text-right")}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {view.items.map((item, i) => (
              <tr key={item.index}>
                <td className={cn(cellCls(i), "text-gray-400")}>{item.index}</td>
                <td className={cellCls(i)}>
                  <p className="font-semibold">{item.name}</p>
                  {item.hsn && <p className="text-[10.5px] text-gray-500">HSN/SAC: {item.hsn}</p>}
                  {view.columns.description && item.description && <p className="text-[10.5px] whitespace-pre-line text-gray-500">{item.description}</p>}
                </td>
                <td className={cn(cellCls(i), "num text-right whitespace-nowrap")}>
                  {item.quantity}
                  {view.columns.unit && item.unit ? ` ${item.unit}` : ""}
                </td>
                <td className={cn(cellCls(i), "num text-right whitespace-nowrap")}>{item.unitPrice}</td>
                {view.columns.discount && <td className={cn(cellCls(i), "num text-right")}>{item.discount}</td>}
                {view.showLineTax && <td className={cn(cellCls(i), "num text-right")}>{item.tax}</td>}
                <td className={cn(cellCls(i), "num text-right font-semibold whitespace-nowrap")}>{item.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex justify-end">
        <div className="w-full max-w-[290px] text-[11.5px]">
          {view.totals.map((row) => (
            <div key={row.label} className={cn("flex justify-between py-0.5", row.muted && "text-gray-500")}>
              <span>{row.label}</span>
              <span className="num">{row.value}</span>
            </div>
          ))}
          {grand}
          {view.balance && (
            <div className="flex justify-between py-1.5 text-[11px]">
              <span className="text-gray-500">{view.balance.label}</span>
              <span className="num font-bold">{view.balance.value}</span>
            </div>
          )}
        </div>
      </div>

      {block("Payment details", view.paymentInfo)}
      {block("Notes", view.notes)}
      {block("Terms & conditions", view.terms)}
      {view.footer && <p className="mt-8 border-t border-gray-200 pt-3 text-[10.5px] text-gray-500">{view.footer}</p>}
    </article>
  );
}
