import type { TaxRate } from "@/lib/calc";
import type { CurrencyCode } from "@/lib/currency";
import type { DocItem, Party } from "@/lib/client/types";
import type { DocumentDesign } from "@/lib/templates";

/** Editor form values. Invoices use dueDate/paymentTerms, estimates use expiryDate. */
export interface DocForm {
  customerId: string;
  number: string;
  issueDate: string;
  dueDate: string;
  expiryDate: string;
  paymentTerms: string;
  reference: string;
  currency: CurrencyCode;
  from: Party;
  billTo: Party;
  items: DocItem[];
  taxRates: TaxRate[];
  shipping: number;
  otherCharges: number;
  otherChargesLabel: string;
  notes: string;
  terms: string;
  paymentInfo: string;
  design: DocumentDesign;
  status?: string;
}
