import type { CurrencyCode } from "@/lib/currency";
import type { EstimateStatus, InvoiceStatus, PaymentMethod } from "@/lib/status";
import type { TaxRate } from "@/lib/calc";
import type { DocumentDesign } from "@/lib/templates";

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface Party {
  name: string;
  company: string;
  email: string;
  phone: string;
  address: string;
  shippingAddress: string;
  website: string;
  taxId: string;
  registrationNumber: string;
}

export interface CustomerRow {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  billingAddress: string;
  shippingAddress: string;
  taxId: string;
  notes: string;
  createdAt: string;
  stats?: { invoices: number; billed: number; outstanding: number; lastInvoice?: string | null };
}

export interface ProductRow {
  id: string;
  name: string;
  sku: string;
  description: string;
  unit: string;
  hsn: string;
  price: number;
  taxRateId: string;
  category: string;
}

export interface InvoiceListRow {
  id: string;
  number: string;
  status: InvoiceStatus;
  customerId: string;
  billTo: { name: string; company?: string };
  issueDate: string;
  dueDate: string;
  currency: CurrencyCode;
  totals: { grandTotal: number };
  amountPaid: number;
  amountDue: number;
  shareToken?: string;
}

export interface EstimateListRow {
  id: string;
  number: string;
  status: EstimateStatus;
  customerId: string;
  billTo: { name: string; company?: string };
  issueDate: string;
  expiryDate: string;
  currency: CurrencyCode;
  totals: { grandTotal: number };
  convertedInvoice?: string;
}

export interface DocItem {
  id?: string;
  productId: string;
  name: string;
  description: string;
  quantity: number;
  unit: string;
  hsn: string;
  unitPrice: number;
  discountType: "percent" | "amount";
  discountValue: number;
  taxRateId: string;
}

export interface PaymentRow {
  id: string;
  date: string;
  amount: number;
  currency: CurrencyCode;
  method: PaymentMethod;
  reference: string;
  notes: string;
  invoiceId: string;
  invoiceNumber: string;
  customerName?: string;
}

export interface FullDocument {
  id: string;
  number: string;
  status: InvoiceStatus | EstimateStatus;
  customerId: string;
  issueDate: string;
  dueDate?: string;
  expiryDate?: string;
  reference: string;
  paymentTerms?: string;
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
  totals: { grandTotal: number; subtotal: number; taxTotal: number; discountTotal: number };
  amountPaid?: number;
  amountDue?: number;
  shareToken?: string;
  payments?: PaymentRow[];
  convertedInvoice?: string;
  fromEstimate?: string;
  sentAt?: string;
  viewedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BusinessProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  taxId: string;
  registrationNumber: string;
  logo: string;
}

export interface Settings {
  defaultCurrency: CurrencyCode;
  defaultTaxRateId: string;
  defaultPaymentTermsDays: number;
  invoicePrefix: string;
  nextInvoiceNumber: number;
  numberPadding: number;
  estimatePrefix: string;
  nextEstimateNumber: number;
  defaultNotes: string;
  defaultTerms: string;
  paymentInfo: string;
  taxRates: TaxRate[];
  design: DocumentDesign;
}

export interface SettingsResponse {
  business: BusinessProfile;
  settings: Settings;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  businessId: string;
}
