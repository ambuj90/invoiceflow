/**
 * WhatsApp chat link with the message filled in. The number is used only when it
 * carries a country code or is a 10-digit Indian mobile; otherwise WhatsApp asks whom to send to.
 */
export function whatsappUrl(text: string, phone?: string): string {
  const raw = (phone ?? "").trim();
  const digits = raw.replace(/\D/g, "");
  let to = "";
  if (raw.startsWith("+") && digits.length >= 8 && digits.length <= 15) to = digits;
  else if (/^[6-9]\d{9}$/.test(digits)) to = `91${digits}`;
  return `https://wa.me/${to}?text=${encodeURIComponent(text)}`;
}
