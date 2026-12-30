import "server-only";
import { cookies } from "next/headers";
import { OWNER_COOKIE, OWNER_TTL_SECONDS, ownerToken, verifyOwnerToken } from "@/lib/owner-token";

/** The owner page exists only when a long random OWNER_KEY is set. */
const ownerKey = () => {
  const key = process.env.OWNER_KEY ?? "";
  return key.length >= 24 ? key : null;
};

export const ownerPageEnabled = () => ownerKey() !== null;

export async function isOwner(): Promise<boolean> {
  const key = ownerKey();
  return key !== null && verifyOwnerToken((await cookies()).get(OWNER_COOKIE)?.value, key);
}

export async function startOwnerSession(typed: string): Promise<boolean> {
  const key = ownerKey();
  // Signing with the typed key and checking with the real one compares them in constant time.
  if (!key || !verifyOwnerToken(ownerToken(typed), key)) return false;
  (await cookies()).set(OWNER_COOKIE, ownerToken(key), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: OWNER_TTL_SECONDS,
  });
  return true;
}

export async function endOwnerSession() {
  (await cookies()).delete(OWNER_COOKIE);
}
