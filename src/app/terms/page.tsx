import type { Metadata } from "next";
import { LegalPage } from "@/features/marketing/LegalPage";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms"
      updated="31 December 2026"
      intro="By creating an account you agree to these terms."
      sections={[
        {
          title: "The service",
          body: ["InvoiceFlow helps you make invoices and estimates and record payments. It does not collect money for you, file GST returns or register e-invoices with the government portal."],
        },
        {
          title: "Your responsibility",
          body: [
            "You decide what goes on an invoice. Check tax rates, tax numbers and totals, and ask your accountant what your invoices must contain.",
            "Keep your password safe and use the service only for lawful business. Keep your own copies of the invoices you need by downloading the PDFs.",
          ],
        },
        {
          title: "Price",
          body: ["InvoiceFlow is free at the moment. If that changes, you will be told before you are asked to pay anything."],
        },
        {
          title: "Availability",
          body: ["The service is new and is provided as it is. It can have errors or be unavailable at times. We are not responsible for business losses that follow from that, as far as the law allows."],
        },
        {
          title: "Leaving",
          body: ["You can stop at any time and ask us to delete your account. We may close accounts used for fraud or abuse."],
        },
      ]}
    />
  );
}
