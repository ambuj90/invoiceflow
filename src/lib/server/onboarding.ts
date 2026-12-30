import { Business, BusinessSettings, User } from "@/models";
import { defaultDesign } from "@/lib/templates";
import type { TaxRate } from "@/lib/calc";

/** Starter tax list, with the Indian GST slabs in force since 22 September 2025. Users can edit, rename or delete any of these. */
export const STARTER_TAX_RATES: TaxRate[] = [
  { id: "gst5", name: "GST 5%", components: [{ name: "CGST", rate: 2.5 }, { name: "SGST", rate: 2.5 }] },
  { id: "gst18", name: "GST 18%", components: [{ name: "CGST", rate: 9 }, { name: "SGST", rate: 9 }] },
  { id: "gst40", name: "GST 40%", components: [{ name: "CGST", rate: 20 }, { name: "SGST", rate: 20 }] },
  { id: "igst5", name: "IGST 5%", components: [{ name: "IGST", rate: 5 }] },
  { id: "igst18", name: "IGST 18%", components: [{ name: "IGST", rate: 18 }] },
  { id: "igst40", name: "IGST 40%", components: [{ name: "IGST", rate: 40 }] },
  { id: "vat20", name: "VAT 20%", components: [{ name: "VAT", rate: 20 }] },
];

/** Creates the user, their business and default settings in one go. */
export async function createBusinessWithDefaults(input: {
  name: string;
  email: string;
  passwordHash: string;
  businessName: string;
  contact?: { phone: string; contactOk: boolean; contactOkAt: Date | null };
}) {
  const business = await Business.create({ name: input.businessName, email: input.email });
  try {
    const user = await User.create({
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      business: business._id,
      ...input.contact,
    });
    business.owner = user._id;
    await business.save();
    await BusinessSettings.create({
      business: business._id,
      taxRates: STARTER_TAX_RATES,
      defaultTaxRateId: "gst18",
      defaultTerms: "Payment is due by the date shown above. Late payments may incur a fee of 1.5% per month.",
      defaultNotes: "Thank you for your business!",
      design: defaultDesign("modern"),
    });
    return { user, business };
  } catch (err) {
    await Business.deleteOne({ _id: business._id });
    throw err;
  }
}
