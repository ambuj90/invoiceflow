/** What is stored about contacting someone. Without permission no number is kept. */
export function contactFields(input: { phone: string; contactOk: boolean }) {
  return { phone: input.contactOk ? input.phone : "", contactOk: input.contactOk, contactOkAt: input.contactOk ? new Date() : null };
}

/** The exact words people agree to. The privacy page explains the same thing. */
export const CONTACT_LABEL = "You may contact me by email or WhatsApp to help me use InvoiceFlow";
