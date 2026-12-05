import { buildDocumentView } from "@/lib/document-view";
import { defaultDesign } from "@/lib/templates";

/** A fictional invoice used to show the product on the landing page. */
export const sampleInvoiceView = buildDocumentView({
  kind: "invoice",
  number: "INV-0217",
  issueDate: "2026-11-24",
  dueDate: "2026-12-09",
  paymentTerms: "Net 15",
  currency: "INR",
  from: {
    name: "Kestrel & Fig Studio",
    address: "4th Floor, Marigold Arcade\nIndiranagar, Bengaluru 560038",
    email: "accounts@kestrelfig.example",
    taxId: "29ABCDE1234F1Z5",
  },
  billTo: {
    name: "Anaya Rao",
    company: "Tidewater Organics Pvt Ltd",
    address: "12 Harbour Road, Kochi 682001",
    email: "anaya@tidewater.example",
  },
  items: [
    { name: "Brand identity refresh", description: "Logo, palette and type system", quantity: 1, unit: "project", unitPrice: 85000, discountType: "percent", discountValue: 10, taxRateId: "gst18" },
    { name: "Packaging design", description: "Three SKUs, print-ready files", quantity: 3, unit: "SKU", unitPrice: 18000, discountType: "percent", discountValue: 0, taxRateId: "gst18" },
    { name: "Photography day", quantity: 1, unit: "day", unitPrice: 24000, discountType: "percent", discountValue: 0, taxRateId: "gst18" },
  ],
  taxRates: [{ id: "gst18", name: "GST 18%", components: [{ name: "CGST", rate: 9 }, { name: "SGST", rate: 9 }] }],
  shipping: 0,
  otherCharges: 0,
  amountPaid: 50000,
  paymentInfo: "HDFC Bank · A/c 50200012345678 · IFSC HDFC0001234\nUPI: kestrelfig@okhdfc",
  design: { ...defaultDesign("modern"), footer: "Thank you for working with us." },
});
