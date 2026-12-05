import type { Metadata } from "next";
import { ProductCatalogue } from "@/features/products/ProductCatalogue";

export const metadata: Metadata = { title: "Products & services" };

export default function ProductsPage() {
  return <ProductCatalogue />;
}
