import { DEMO_EMAIL } from "@/lib/demo-email";

export { DEMO_EMAIL };
export const EMPTY_EMAIL = "fresh@invoiceflow.app";
/** Accounts made by `npm run seed`. */
export const SEEDED_EMAILS = [DEMO_EMAIL, EMPTY_EMAIL];
export const DEMO_PASSWORD = "Demo@2026";
export const DEMO_NAME = "Demo visitor";
/** Accounts made by the "Open the demo" button. */
export const PRIVATE_DEMO_EMAIL = /^demo-[0-9a-f]{16}@invoiceflow\.app$/;

export const demoLoginEnabled = () => process.env.DEMO_LOGIN_ENABLED === "true";
