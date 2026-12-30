"use client";

import { api } from "./api";
import type { DocItem, FullDocument, Party, SettingsResponse } from "./types";
import { addDays, todayIso } from "@/lib/dates";

/**
 * Lets a demo visitor take a bill they made into their new account. Only this tab
 * remembers it, and only the customer, items and amounts go across: the made-up
 * seller, bank details and terms of the demo business stay behind.
 */
const MINE = "invoiceflow.demo-bills";
const KEEP = "invoiceflow.keep-bill";

type Kept = Pick<FullDocument, "billTo" | "items" | "taxRates" | "currency" | "shipping" | "otherCharges" | "otherChargesLabel">;

const read = <T,>(key: string): T | null => {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? "null") as T | null;
  } catch {
    return null;
  }
};
const write = (key: string, value: unknown) => {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be blocked; the visitor then simply starts with an empty account.
  }
};

export const rememberDemoBill = (id: string) => write(MINE, [...(read<string[]>(MINE) ?? []), id].slice(-50));
export const isOwnDemoBill = (id: string) => (read<string[]>(MINE) ?? []).includes(id);

export function keepBill(inv: FullDocument) {
  const { billTo, items, taxRates, currency, shipping, otherCharges, otherChargesLabel } = inv;
  write(KEEP, { billTo, items, taxRates, currency, shipping, otherCharges, otherChargesLabel } satisfies Kept);
}
export const hasKeptBill = () => read<Kept>(KEEP) !== null;

/** Saves the kept bill as a draft in the account that was just created. Returns its id, or null when there is none. */
export async function saveKeptBill(): Promise<string | null> {
  const kept = read<Kept>(KEEP);
  if (!kept) return null;
  const { business, settings }: SettingsResponse = await api("/api/settings");
  const party = kept.billTo;
  const customer = await api<{ id: string }>("/api/customers", {
    body: { name: party.name, company: party.company, email: party.email, phone: party.phone, billingAddress: party.address, shippingAddress: party.shippingAddress, taxId: party.taxId, notes: "" },
  });
  const issueDate = todayIso();
  const { name, email, phone, address, website, taxId, registrationNumber } = business;
  const from: Party = { name, email, phone, address, website, taxId, registrationNumber, company: "", shippingAddress: "" };
  const items: DocItem[] = kept.items.map((i) => ({ ...i, id: undefined, productId: "" }));
  const saved = await api<{ id: string }>("/api/invoices", {
    body: {
      ...kept,
      items,
      from,
      customerId: customer.id,
      number: "",
      issueDate,
      dueDate: addDays(issueDate, settings.defaultPaymentTermsDays),
      paymentTerms: settings.defaultPaymentTermsDays ? `Net ${settings.defaultPaymentTermsDays}` : "Due on receipt",
      reference: "",
      notes: settings.defaultNotes,
      terms: settings.defaultTerms,
      paymentInfo: settings.paymentInfo,
      design: settings.design,
      status: "draft",
    },
  });
  write(KEEP, null);
  write(MINE, null);
  return saved.id;
}
