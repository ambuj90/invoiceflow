import { authed } from "@/lib/api";
import { Invoice } from "@/models";
import { findOwned } from "@/lib/server/documents";
import { pdfResponse, renderDocumentPdf } from "@/lib/pdf/render";

export const runtime = "nodejs";

export const GET = authed(async (req, { auth, params }) => {
  const invoice = await findOwned(Invoice, auth.businessId, params.id, "Invoice");
  const buffer = await renderDocumentPdf(auth.businessId, "invoice", invoice.toObject());
  return pdfResponse(buffer, `${invoice.number}.pdf`, req.nextUrl.searchParams.get("download") === "1");
});
