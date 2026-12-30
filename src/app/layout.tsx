import type { Metadata, Viewport } from "next";
import "@fontsource-variable/public-sans";
import "@fontsource-variable/bricolage-grotesque";
import "./globals.css";
import { ToastProvider } from "@/components/ui/toast";
import { SITE_URL } from "@/lib/site";

const DESCRIPTION =
  "Create GST-ready invoices and estimates, track payments and see what's outstanding. Built for freelancers and small businesses.";

export const metadata: Metadata = {
  title: { default: "InvoiceFlow — invoices, estimates and payments", template: "%s · InvoiceFlow" },
  description: DESCRIPTION,
  applicationName: "InvoiceFlow",
  metadataBase: new URL(SITE_URL),
  openGraph: { type: "website", siteName: "InvoiceFlow", title: "InvoiceFlow — GST invoices for small businesses", description: DESCRIPTION },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0e6b53", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
