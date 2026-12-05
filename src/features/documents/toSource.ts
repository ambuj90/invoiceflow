import type { DocumentSource } from "@/lib/document-view";
import type { FullDocument } from "@/lib/client/types";
import { defaultDesign } from "@/lib/templates";

/** Converts a document from the API into the template engine's input. */
export function docToSource(doc: FullDocument, kind: "invoice" | "estimate", logo: string): DocumentSource {
  return {
    kind,
    number: doc.number,
    issueDate: doc.issueDate,
    dueDate: (kind === "invoice" ? doc.dueDate : doc.expiryDate) ?? "",
    reference: doc.reference,
    paymentTerms: kind === "invoice" ? doc.paymentTerms : "",
    currency: doc.currency,
    from: doc.from,
    billTo: doc.billTo,
    logo,
    items: doc.items,
    taxRates: doc.taxRates,
    shipping: doc.shipping,
    otherCharges: doc.otherCharges,
    otherChargesLabel: doc.otherChargesLabel,
    amountPaid: kind === "invoice" ? (doc.amountPaid ?? 0) : 0,
    notes: doc.notes,
    terms: doc.terms,
    paymentInfo: doc.paymentInfo,
    design: { ...defaultDesign(), ...doc.design },
  };
}
