export const CURRENCIES = [
  { code: "INR", name: "Indian Rupee", locale: "en-IN" },
  { code: "USD", name: "US Dollar", locale: "en-US" },
  { code: "EUR", name: "Euro", locale: "de-DE" },
  { code: "GBP", name: "British Pound", locale: "en-GB" },
  { code: "AUD", name: "Australian Dollar", locale: "en-AU" },
  { code: "CAD", name: "Canadian Dollar", locale: "en-CA" },
  { code: "SGD", name: "Singapore Dollar", locale: "en-SG" },
  { code: "AED", name: "UAE Dirham", locale: "en-AE" },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]["code"];

export const CURRENCY_CODES = CURRENCIES.map((c) => c.code) as [CurrencyCode, ...CurrencyCode[]];

const formatters = new Map<string, Intl.NumberFormat>();

function formatter(code: CurrencyCode, compact: boolean): Intl.NumberFormat {
  const key = `${code}:${compact}`;
  let f = formatters.get(key);
  if (!f) {
    const locale = CURRENCIES.find((c) => c.code === code)?.locale ?? "en-US";
    f = new Intl.NumberFormat(locale, {
      style: "currency",
      currency: code,
      ...(compact
        ? { notation: "compact", maximumFractionDigits: 1 }
        : { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    });
    formatters.set(key, f);
  }
  return f;
}

/** Formats an amount in the currency's own locale, e.g. ₹12,45,500.00 or €1.234,50. */
export function formatMoney(amount: number, code: CurrencyCode = "INR"): string {
  return formatter(code, false).format(Number.isFinite(amount) ? amount : 0);
}

/** Short form for dashboard tiles, e.g. ₹12.5L or $4.2K. */
export function formatMoneyCompact(amount: number, code: CurrencyCode = "INR"): string {
  return formatter(code, true).format(Number.isFinite(amount) ? amount : 0);
}
