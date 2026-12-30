# InvoiceFlow

Invoicing for freelancers and small businesses. Create GST-ready invoices and estimates, send them as a private link or PDF, record payments, and see at a glance what has been paid, what is outstanding and what is overdue.

Built with Next.js, TypeScript, Tailwind CSS and MongoDB.

**Live demo:** [invoiceflow.ambujsharma.com](https://invoiceflow.ambujsharma.com/) (use "Open the demo")  
**Video walkthrough:** [Build a Real Full-Stack App with AI (Claude): Part 1](https://www.youtube.com/watch?v=9U54mJzQKuk)  
**Build write-up:** [How I built InvoiceFlow with Claude](https://ambujsharma.com/blog/build-full-stack-app-with-claude-invoiceflow/)  
**Case study:** [InvoiceFlow on ambujsharma.com](https://ambujsharma.com/work/invoiceflow-invoice-management-software/)

## Features

**Invoices**
- Split-screen editor with a live preview. On phones it becomes Edit / Preview tabs with a sticky save bar.
- Customer picker with inline "new customer", plus per-document billing and shipping details.
- Line items with quantity, unit, unit price, discount (percent or fixed), tax, description. Add, duplicate, reorder and remove lines.
- Fill a line from your product catalogue in one click.
- Shipping and other charges, automatic subtotal, discount, tax breakdown, total, amount paid and balance.
- Statuses: Draft, Sent, Viewed, Partially paid, Paid, Overdue, Cancelled. Payment- and date-driven statuses update on their own.
- List with search, status tabs, customer filter, date range, sorting and pagination.
- View, edit, duplicate, download PDF, print, send, copy share link, cancel, delete.
- Activity history on every invoice.

**Taxes and currencies**
- Configurable tax rates with components, e.g. GST 18% = CGST 9% + SGST 9%, IGST, VAT or any custom rate. Nothing is hard-wired to one country.
- Documents keep a snapshot of the rates they used, so changing settings never alters old invoices.
- INR, USD, EUR, GBP, AUD, CAD, SGD and AED with locale-correct formatting (₹12,45,500.00, €1.234,50).

**Templates and PDFs**
- Five original layouts: Classic, Modern, Minimal, Professional and Corporate.
- Per-document brand colour, font, title, footer, tax display (summary / per line / both), logo on or off, and which item columns to show.
- Real vector PDFs rendered on the server with `@react-pdf/renderer` (not screenshots). Text is selectable, rows never split across pages, long invoices paginate with page numbers.
- The on-screen preview and the PDF read the same layout definition, so they match.

**Payments, estimates, customers, products**
- Record payments (bank transfer, cash, card, UPI, cheque, other) with reference and notes. Overpayment is blocked. Editing or deleting a payment re-totals the invoice.
- Estimates / quotations with Draft, Sent, Accepted, Declined, Expired and Converted states. Convert to an invoice in one click.
- Customer directory with billed, outstanding and last-invoice figures, search, filter and sort. Profiles show invoice, payment and estimate history.
- Product and service catalogue with SKU, unit, price, tax and category.

**Dashboard**
- Total billed split into collected, not yet due and overdue.
- Invoice counts, 12-month billed vs collected chart, status breakdown, recent invoices and customers.

**Accounts and security**
- Register, sign in, sign out, forgot password and reset password.
- Sessions are signed JWTs in an `httpOnly` cookie. Resetting a password signs out every other session.
- Account lockout after 5 failed sign-ins. Passwords hashed with bcrypt (cost 12). Reset tokens stored as SHA-256 hashes and expire after 30 minutes.
- Every API route checks the session and scopes every query to the user's business.
- All input validated server-side with Zod (shared with the forms). Search text is regex-escaped. Logo uploads are checked by file signature (PNG, JPEG, WebP only, 300 KB max).
- Audit log of create, update, delete, send, payment and sign-in events.
- Security headers (nosniff, frame options, referrer policy).

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, route handlers, `proxy.ts` for route protection) |
| UI | React 19, TypeScript (strict), Tailwind CSS 4, lucide-react icons |
| Forms | React Hook Form + Zod |
| Data fetching | SWR |
| Database | MongoDB with Mongoose 9 |
| Auth | `jose` (JWT), `bcryptjs` |
| PDF | `@react-pdf/renderer` with bundled DejaVu fonts (cover ₹, €, £) |
| Tests | Vitest |

## Project structure

```
src/
  app/
    (auth)/            sign in, register, forgot / reset password
    (app)/             signed-in area: dashboard, invoices, estimates, payments,
                       customers, products, settings
    api/               route handlers (auth, customers, products, invoices,
                       estimates, payments, settings, dashboard, public share)
    i/[token]/         public invoice page for share links
  components/          brand, layout shell and the UI kit (buttons, fields,
                       modal, drawer, toasts, confirm dialog, skeletons…)
  features/            screens grouped by feature (documents editor, invoices,
                       estimates, customers, products, payments, settings…)
  lib/
    calc.ts            invoice arithmetic (shared by browser and server)
    document-view.ts   turns a document into what templates draw
    templates.ts       the five layout definitions
    validation.ts      Zod schemas used by forms and API
    pdf/               PDF document and renderer
    server/            numbering, totals, payment sync, serialisation
    auth/              session tokens and password helpers
  models/              Mongoose models
  proxy.ts             redirects signed-out users away from app pages
scripts/seed.ts        demo data
tests/                 unit tests
```

### Data model

Separate collections with indexes on every query path, all scoped by `business`:

`User`, `Business`, `BusinessSettings`, `Customer`, `Product`, `Invoice`, `InvoiceItem` (line items for invoices and estimates), `Payment`, `Estimate`, `InvoiceTemplate` (template catalogue) and `ActivityLog`.

Invoices store a snapshot of the seller, buyer and tax rates at the time they were saved. Totals are always recomputed on the server; totals sent by the browser are ignored.

## Getting started

Requirements: Node.js 20.12 or newer, and MongoDB 6+ (local or Atlas).

```bash
git clone https://github.com/ambuj90/invoiceflow.git
cd invoiceflow
npm install
cp .env.example .env.local    # then edit the values
npm run seed                  # optional: load demo data
npm run dev                   # http://localhost:3000
```

### Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | yes | MongoDB connection string |
| `MONGODB_DB` | no | Database name, if it isn't in the URI |
| `AUTH_SECRET` | recommended | At least 32 random characters (`openssl rand -base64 48`). If unset, a key is derived from `MONGODB_URI` |
| `APP_URL` | no | Public base URL for share and reset links. Defaults to the address the request came in on |
| `DEMO_LOGIN_ENABLED` | no | `true` shows "Open the demo" on the sign-in page; each visitor gets a private copy, deleted after a day. Use `false` for a real business |
| `RESEND_API_KEY`, `MAIL_FROM` | no | Sends password-reset emails through [Resend](https://resend.com). Until both are set, the reset page shows the contact address |

Never commit `.env.local`. Only `.env.example` belongs in git.

### MongoDB setup

**Local:** install MongoDB Community, start it, and use `MONGODB_URI=mongodb://127.0.0.1:27017/invoiceflow`.

**Atlas:**
1. Create a free cluster at [cloud.mongodb.com](https://cloud.mongodb.com).
2. Under Database Access, add a user with read/write access.
3. Under Network Access, allow your IP. For Vercel, allow `0.0.0.0/0` or use Atlas's Vercel integration.
4. Copy the connection string (Drivers → Node.js), put the password in, add `/invoiceflow` before the `?`, and set it as `MONGODB_URI`.

Mongoose builds the indexes when the app first connects, and `npm run seed` syncs them explicitly.

### Demo accounts

With `DEMO_LOGIN_ENABLED=true`, "Open the demo" gives every visitor a private copy of the sample business. Copies older than a day are deleted the next time someone opens the demo.

For development, `npm run seed` creates two fictional accounts (and replaces them if they already exist; other users are never touched). Their password is published here, so signing in with it is blocked in production:

| Email | Password | Contents |
| --- | --- | --- |
| `demo@invoiceflow.app` | `Demo@2026` | 1 business, 10 customers, 20 products, 25 invoices in every status, 10 payments, 6 estimates, one 28-line invoice that runs to a second PDF page, and one USD invoice |
| `fresh@invoiceflow.app` | `Demo@2026` | An empty business, for checking empty states |

All demo names, addresses, tax numbers and figures are invented.

### Knowing your users

All optional; leave a variable empty and that part stays off.

- **Sign-up** asks for a WhatsApp number (optional) and permission to be contacted (never ticked by default). A number is stored only with permission, and is deleted when the person unticks the box in Settings.
- **`TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`**: a message to you for every new account.
- **`OWNER_KEY`** (24+ characters): opens `/owner`, a private list of accounts with sign-up date and number of bills. Contact buttons appear only for people who agreed.
- **`NEXT_PUBLIC_SUPPORT_WHATSAPP`**: the number behind "Stuck? WhatsApp us". Everyone can see it. Without it the number in `src/lib/site.ts` is used.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | TypeScript, strict mode |
| `npm run lint` | ESLint (Next.js core-web-vitals + TypeScript rules) |
| `npm test` | Unit tests: calculations, rounding, tax splits, statuses, validation, document totals |
| `npm run seed` | Load demo data into the database in `MONGODB_URI` |
| `npm run check` | Typecheck, lint, test and build in one go |

## Deploying to Vercel + MongoDB Atlas

1. Push the repository to GitHub and import it in Vercel. The framework preset is detected automatically.
2. Connect a database. The quickest way is Vercel's **MongoDB Atlas** integration (Project → Storage), which creates a free cluster and sets `MONGODB_URI` for you. Or create a cluster on Atlas yourself and add `MONGODB_URI` under Project → Settings → Environment Variables.
   Add `AUTH_SECRET` too (recommended), and `DEMO_LOGIN_ENABLED=true` if you want the public demo.
3. Deploy. PDF routes run on the Node.js runtime and bundle the fonts from `public/fonts` (see `outputFileTracingIncludes` in `next.config.ts`).
4. With `DEMO_LOGIN_ENABLED=true`, "Open the demo" works straight away; there is nothing to load first.

Production notes:
- The MongoDB connection is cached across serverless invocations (`src/lib/db.ts`).
- Session cookies are `Secure` in production. Serve the app over HTTPS only.
- Logos are stored in the database as small data URLs, so no file storage service is needed.

## Screenshots

_Add screenshots of the dashboard, invoice editor, invoice PDF and mobile views here._

## Future improvements

- Email delivery of invoices and password-reset links (Resend, SES or SMTP). Today "Send" opens the user's mail app with the share link, and reset links go to the server log.
- Online payments through Razorpay or Stripe on the public invoice page.
- Recurring invoices and automatic payment reminders.
- Multiple users per business with roles.
- Credit notes, and exporting data to CSV or accounting software.
- End-to-end tests against a test database (Playwright + mongodb-memory-server).

## License

MIT. Bundled DejaVu fonts are under their own free licence (`public/fonts/DEJAVU-LICENSE.txt`).
