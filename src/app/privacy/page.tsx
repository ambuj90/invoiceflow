import type { Metadata } from "next";
import { LegalPage } from "@/features/marketing/LegalPage";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy"
      updated="31 December 2026"
      intro="This page says what InvoiceFlow stores, why, and how to have it removed."
      sections={[
        {
          title: "What we store",
          body: [
            "Your account: name, email address and a scrambled (hashed) form of your password. We can't read the password itself.",
            "Your WhatsApp number, only if you type it in and tick the box that lets us contact you, with the date you agreed.",
            "What you enter: business details, logo, customers, products, estimates, invoices and payments, including any tax numbers and bank or UPI details you choose to print on an invoice.",
            "A history of actions in your account, such as creating an invoice or signing in, with the time and, for some actions, the IP address.",
          ],
        },
        {
          title: "How it is used",
          body: [
            "To run the service for you: to show your records, make PDFs and share links, and keep the account secure. We don't sell your data and don't use your customers' details for marketing.",
            "The person who runs InvoiceFlow sees a list of accounts: name, business name, email, sign-up date, how many bills were made and, if you agreed to be contacted, your number. The list doesn't show what is on a bill.",
          ],
        },
        {
          title: "When we contact you",
          body: [
            "If you tick the box at sign-up, or later in Settings, we may write to you by email or WhatsApp to help you use InvoiceFlow and ask what to improve. The box is never ticked for you, and the app works the same without it.",
            "To stop this, untick it in Settings, or tell us. Your number is then deleted from your account. We still send messages the service needs, such as a password reset you asked for.",
          ],
        },
        {
          title: "Share links",
          body: ["When you send an invoice, anyone who has its link can open it and download the PDF. Send the link only to the customer it is meant for."],
        },
        {
          title: "The demo",
          body: ["Each visitor gets a separate copy of a made-up business. A copy is deleted some time after 24 hours. Don't enter real names, tax numbers or bank details there. If you choose to keep a bill you made there, your browser holds it until your account is created."],
        },
        {
          title: "Cookies and providers",
          body: [
            "We use one cookie, to keep you signed in.",
            "When someone signs up, their name, business name, email and, if they agreed to be contacted, their number are sent to the owner's private Telegram chat, so new users get help quickly.",
            "The app and its database run on hosting providers that store the data on our behalf, which can be outside India.",
          ],
        },
        {
          title: "Seeing, correcting or deleting your data",
          body: ["You can correct your records in the app at any time. To get a copy of your data or have the account deleted, write to the address below from the email you sign in with."],
        },
      ]}
    />
  );
}
