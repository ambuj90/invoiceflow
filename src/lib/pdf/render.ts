import "server-only";
import { createElement } from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { Business } from "@/models";
import { buildDocumentView, type DocumentSource } from "@/lib/document-view";
import { loadItems } from "@/lib/server/documents";
import { toIsoDate } from "@/lib/server/serialize";
import { defaultDesign, type DocumentDesign } from "@/lib/templates";
import type { CurrencyCode } from "@/lib/currency";
import type { TaxRate } from "@/lib/calc";
import { PdfDocument } from "./PdfDocument";
import { registerPdfFonts } from "./fonts";

type StoredDoc = Record<string, unknown> & { _id: unknown };

/** Renders a saved invoice or estimate to a PDF buffer (vector text, paginated). */
export async function renderDocumentPdf(businessId: string, kind: "invoice" | "estimate", doc: StoredDoc): Promise<Buffer> {
  registerPdfFonts();
  const [items, business] = await Promise.all([
    loadItems(businessId, doc._id as string),
    Business.findById(businessId).select("+logo").lean(),
  ]);
  const design = { ...defaultDesign(), ...(doc.design as Partial<DocumentDesign>) } as DocumentDesign;
  const source: DocumentSource = {
    kind,
    number: String(doc.number ?? ""),
    issueDate: toIsoDate(doc.issueDate as Date),
    dueDate: toIsoDate((kind === "invoice" ? doc.dueDate : doc.expiryDate) as Date),
    reference: String(doc.reference ?? ""),
    paymentTerms: kind === "invoice" ? String(doc.paymentTerms ?? "") : "",
    currency: doc.currency as CurrencyCode,
    from: doc.from as DocumentSource["from"],
    billTo: doc.billTo as DocumentSource["billTo"],
    logo: business?.logo ?? "",
    items,
    taxRates: (doc.taxRates as TaxRate[]) ?? [],
    shipping: Number(doc.shipping ?? 0),
    otherCharges: Number(doc.otherCharges ?? 0),
    otherChargesLabel: String(doc.otherChargesLabel ?? ""),
    amountPaid: kind === "invoice" ? Number(doc.amountPaid ?? 0) : 0,
    notes: String(doc.notes ?? ""),
    terms: String(doc.terms ?? ""),
    paymentInfo: String(doc.paymentInfo ?? ""),
    design,
  };
  return renderToBuffer(createElement(PdfDocument, { view: buildDocumentView(source) }) as Parameters<typeof renderToBuffer>[0]);
}

export function pdfResponse(buffer: Buffer, filename: string, download: boolean): Response {
  const safe = filename.replace(/[^\w.-]+/g, "_");
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${safe}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
