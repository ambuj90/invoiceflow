import { afterEach, describe, expect, it, vi } from "vitest";
import { contactFields } from "@/lib/contact";
import { ownerToken, verifyOwnerToken } from "@/lib/owner-token";
import { supportLink } from "@/lib/support";
import { contactSchema, registerSchema } from "@/lib/validation";

vi.mock("server-only", () => ({}));

const person = { name: "Asha", businessName: "Asha Traders", email: "asha@shop.example", password: "abcd1234" };

describe("sign-up contact details", () => {
  it("needs neither a number nor permission", () => {
    expect(registerSchema.parse(person)).toMatchObject({ phone: "", contactOk: false });
  });
  it("doesn't take a number without permission", () => {
    expect(registerSchema.safeParse({ ...person, phone: "9876543210" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...person, phone: "9876543210", contactOk: true }).success).toBe(true);
  });
  it("checks the number", () => {
    for (const phone of ["98765 43210", "+91 98765-43210", "+44 20 7946 0811"]) expect(contactSchema.safeParse({ phone }).success).toBe(true);
    for (const phone of ["12345", "080 4718 2290", "call me", "+12"]) expect(contactSchema.safeParse({ phone }).success).toBe(false);
  });
  it("drops the number when permission is withdrawn", () => {
    expect(contactFields({ phone: "9876543210", contactOk: false })).toEqual({ phone: "", contactOk: false, contactOkAt: null });
    expect(contactFields({ phone: "9876543210", contactOk: true })).toMatchObject({ phone: "9876543210", contactOk: true });
  });
});

describe("supportLink", () => {
  it("opens WhatsApp only with a usable number", () => {
    expect(supportLink("+919876543210")).toMatchObject({ whatsapp: true, href: expect.stringContaining("wa.me/919876543210?") });
    expect(supportLink("").whatsapp).toBe(false);
    expect(supportLink().href).toContain("wa.me/918273727091?");
    expect(supportLink("123").href).toMatch(/^mailto:/);
  });
});

describe("owner token", () => {
  const key = "k".repeat(48);
  it("accepts its own token and nothing else", () => {
    expect(verifyOwnerToken(ownerToken(key), key)).toBe(true);
    expect(verifyOwnerToken(ownerToken("wrong"), key)).toBe(false);
    for (const bad of [undefined, "", ".", "abc.def", `9999999999999.${"0".repeat(64)}`]) expect(verifyOwnerToken(bad, key)).toBe(false);
  });
  it("runs out", () => expect(verifyOwnerToken(ownerToken(key, Date.now() - 8 * 86_400_000), key)).toBe(false));
});

describe("notifyOwner", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  it("sends nothing until it is set up", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const { notifyOwner } = await import("@/lib/server/notify");
    await notifyOwner("hi");
    expect(fetch).not.toHaveBeenCalled();
  });
  it("sends plain text, and never throws or logs the bot token", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "123:secret");
    vi.stubEnv("TELEGRAM_CHAT_ID", "42");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetch = vi.fn().mockResolvedValueOnce(new Response("{}")).mockRejectedValueOnce(new Error("failed https://api.telegram.org/bot123:secret"));
    vi.stubGlobal("fetch", fetch);
    const { notifyOwner } = await import("@/lib/server/notify");
    await notifyOwner("नया <b>account</b>");
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({ chat_id: "42", text: "नया <b>account</b>" });
    expect(JSON.parse(fetch.mock.calls[0][1].body)).not.toHaveProperty("parse_mode");
    await expect(notifyOwner("x")).resolves.toBeUndefined();
    expect(JSON.stringify(warn.mock.calls)).not.toContain("secret");
  });
});
