import { open, notFound } from "@/lib/api";
import { Invoice } from "@/models";
import { pdfResponse, renderDocumentPdf } from "@/lib/pdf/render";

export const runtime = "nodejs";
const TOKEN = /^[A-Za-z0-9_-]{20,40}$/;

export const GET = open(async (req, { params }) => {
  if (!TOKEN.test(params.token)) throw notFound("Invoice");
  const invoice = await Invoice.findOne({ shareToken: params.token, status: { $nin: ["draft", "cancelled"] } });
  if (!invoice) throw notFound("Invoice");
  const buffer = await renderDocumentPdf(String(invoice.business), "invoice", invoice.toObject());
  return pdfResponse(buffer, `${invoice.number}.pdf`, req.nextUrl.searchParams.get("download") === "1");
});
