import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/dashboard", "/invoices", "/estimates", "/customers", "/products", "/payments", "/settings", "/owner"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
