import type { Metadata } from "next";
import { CustomerList } from "@/features/customers/CustomerList";

export const metadata: Metadata = { title: "Customers" };

export default function CustomersPage() {
  return <CustomerList />;
}
