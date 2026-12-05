import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // @react-pdf/renderer and mongoose run on the server only and ship their own Node code.
  serverExternalPackages: ["@react-pdf/renderer", "mongoose"],
  // PDF routes read the font files at runtime; make sure Vercel bundles them.
  outputFileTracingIncludes: {
    "/api/invoices/[id]/pdf": ["./public/fonts/**/*"],
    "/api/estimates/[id]/pdf": ["./public/fonts/**/*"],
    "/api/public/invoices/[token]/pdf": ["./public/fonts/**/*"],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
