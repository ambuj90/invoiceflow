import { createHmac, timingSafeEqual } from "node:crypto";

export const OWNER_COOKIE = "invoiceflow_owner";
export const OWNER_TTL_SECONDS = 7 * 24 * 3600;

const sign = (expires: string, key: string) => createHmac("sha256", key).update(`owner:${expires}`).digest("hex");

/** A signed expiry time. Changing OWNER_KEY makes every older token useless. */
export function ownerToken(key: string, now = Date.now()): string {
  const expires = String(now + OWNER_TTL_SECONDS * 1000);
  return `${expires}.${sign(expires, key)}`;
}

export function verifyOwnerToken(token: string | undefined, key: string, now = Date.now()): boolean {
  const [expires, mac] = (token ?? "").split(".");
  if (!/^\d+$/.test(expires ?? "") || !/^[0-9a-f]{64}$/.test(mac ?? "")) return false;
  const same = timingSafeEqual(Buffer.from(mac, "hex"), Buffer.from(sign(expires, key), "hex"));
  return same && Number(expires) > now;
}
