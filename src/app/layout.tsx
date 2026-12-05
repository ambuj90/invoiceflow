import type { Metadata, Viewport } from "next";
import "@fontsource-variable/public-sans";
import "@fontsource-variable/bricolage-grotesque";
import "./globals.css";
import { ToastProvider } from "@/components/ui/toast";

export const metadata: Metadata = {
  title: { default: "InvoiceFlow — invoices, estimates and payments", template: "%s · InvoiceFlow" },
  description:
    "Create GST-ready invoices and estimates, track payments and see what's outstanding. Built for freelancers and small businesses.",
  applicationName: "InvoiceFlow",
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
