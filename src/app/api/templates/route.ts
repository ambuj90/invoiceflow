import { authed } from "@/lib/api";
import { InvoiceTemplate } from "@/models";
import { TEMPLATES, TEMPLATE_IDS } from "@/lib/templates";

/** Template catalogue. Falls back to the built-in list if the collection hasn't been seeded. */
export const GET = authed(async () => {
  const rows = await InvoiceTemplate.find({ active: true }).sort({ sortOrder: 1 }).lean();
  if (rows.length) {
    return rows
      .filter((r) => r.key in TEMPLATES)
      .map((r) => ({ ...TEMPLATES[r.key], name: r.name, description: r.description }));
  }
  return TEMPLATE_IDS.map((id) => TEMPLATES[id]);
});
