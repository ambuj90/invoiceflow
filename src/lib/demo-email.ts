export const DEMO_EMAIL = "demo@invoiceflow.app";

/** True for the seeded demo account and for the private copies visitors get. */
export const isDemoEmail = (email?: string) => /^demo(-[0-9a-f]{16})?@invoiceflow\.app$/.test(email ?? "");
