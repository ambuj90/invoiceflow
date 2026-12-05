import type { Metadata } from "next";
import { PaymentHistory } from "@/features/payments/PaymentHistory";

export const metadata: Metadata = { title: "Payments" };

export default function PaymentsPage() {
  return <PaymentHistory />;
}
