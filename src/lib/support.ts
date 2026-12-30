import { CONTACT_EMAIL, CONTACT_WHATSAPP } from "./site";
import { whatsappUrl } from "./whatsapp";

const NUMBER = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || CONTACT_WHATSAPP;
const MESSAGE = "Hi, I need help with InvoiceFlow: ";

/** Where "Need help?" goes: WhatsApp when the support number is usable, otherwise email. */
export function supportLink(number = NUMBER): { href: string; whatsapp: boolean } {
  const url = whatsappUrl(MESSAGE, number);
  // whatsappUrl leaves the number out when it can't use it; that link would reach nobody.
  if (number && !url.includes("wa.me/?")) return { href: url, whatsapp: true };
  return { href: `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("InvoiceFlow help")}`, whatsapp: false };
}
