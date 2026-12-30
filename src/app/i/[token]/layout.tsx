import type { Metadata } from "next";

/** Customer invoices are private links: keep them out of search engines and give them a neutral preview. */
export const metadata: Metadata = {
  title: "Invoice",
  description: "View and download your invoice.",
  robots: { index: false, follow: false },
  openGraph: { title: "Your invoice", description: "View and download your invoice.", siteName: "InvoiceFlow" },
};

export default function SharedInvoiceLayout({ children }: { children: React.ReactNode }) {
  return children;
}
