import { describe, expect, it } from "vitest";
import { taxIdLine } from "@/lib/document-view";
import { isDemoEmail } from "@/lib/demo-email";
import { lineItemSchema, resetLinkSchema } from "@/lib/validation";
import { whatsappUrl } from "@/lib/whatsapp";

describe("whatsappUrl", () => {
  it("uses a number with a country code", () => expect(whatsappUrl("hi", "+91 97400 55667")).toBe("https://wa.me/919740055667?text=hi"));
  it("adds 91 to a 10-digit Indian mobile", () => expect(whatsappUrl("hi", "97400-55667")).toBe("https://wa.me/919740055667?text=hi"));
  it("leaves the number out when it is unclear", () => {
    expect(whatsappUrl("hi", "080 4718 2290")).toBe("https://wa.me/?text=hi");
    expect(whatsappUrl("hi")).toBe("https://wa.me/?text=hi");
  });
  it("encodes the message", () => expect(whatsappUrl("a & b\nhttps://x.y")).toBe("https://wa.me/?text=a%20%26%20b%0Ahttps%3A%2F%2Fx.y"));
});

describe("taxIdLine", () => {
  it("labels a GST number as GSTIN", () => expect(taxIdLine("29AAKCK4821M1Z7")).toBe("GSTIN: 29AAKCK4821M1Z7"));
  it("keeps Tax ID for other countries", () => expect(taxIdLine("GB 284 1934 77")).toBe("Tax ID: GB 284 1934 77"));
});

describe("HSN/SAC", () => {
  const item = { name: "Repair", quantity: 1, unitPrice: 100, discountType: "percent" as const, discountValue: 0 };
  it("accepts 2 to 8 digits or nothing", () => {
    expect(lineItemSchema.parse({ ...item, hsn: "998713" }).hsn).toBe("998713");
    expect(lineItemSchema.parse(item).hsn).toBe("");
    expect(lineItemSchema.safeParse({ ...item, hsn: "ABC" }).success).toBe(false);
    expect(lineItemSchema.safeParse({ ...item, hsn: "123456789" }).success).toBe(false);
  });
});

describe("isDemoEmail", () => {
  it("knows the seeded and the private demo accounts only", () => {
    expect(isDemoEmail("demo@invoiceflow.app")).toBe(true);
    expect(isDemoEmail("demo-0123456789abcdef@invoiceflow.app")).toBe(true);
    expect(isDemoEmail("demo-shop@invoiceflow.app")).toBe(false);
    expect(isDemoEmail(undefined)).toBe(false);
  });
});

describe("resetLinkSchema", () => {
  it("accepts only a record id", () => {
    expect(resetLinkSchema.safeParse({ id: "6b369ccf34d164420fcb2964" }).success).toBe(true);
    expect(resetLinkSchema.safeParse({ id: { $ne: null } }).success).toBe(false);
    expect(resetLinkSchema.safeParse({}).success).toBe(false);
  });
});
