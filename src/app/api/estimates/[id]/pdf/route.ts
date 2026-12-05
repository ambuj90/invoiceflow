import { authed } from "@/lib/api";
import { Estimate } from "@/models";
import { findOwned } from "@/lib/server/documents";
import { pdfResponse, renderDocumentPdf } from "@/lib/pdf/render";

export const runtime = "nodejs";

export const GET = authed(async (req, { auth, params }) => {
  const estimate = await findOwned(Estimate, auth.businessId, params.id, "Estimate");
  const buffer = await renderDocumentPdf(auth.businessId, "estimate", estimate.toObject());
  return pdfResponse(buffer, `${estimate.number}.pdf`, req.nextUrl.searchParams.get("download") === "1");
});
