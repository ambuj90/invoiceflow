import "server-only";
import { cookies } from "next/headers";
import { connectDb } from "@/lib/db";
import { User } from "@/models";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, signSession, verifySession } from "./token";

export interface AuthContext {
  userId: string;
  businessId: string;
  name: string;
  email: string;
}

export async function startSession(user: { id: string; businessId: string; sessionVersion: number }) {
  const token = await signSession({ sub: user.id, bid: user.businessId, sv: user.sessionVersion });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function endSession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

/**
 * Reads the session cookie and confirms the user still exists and the token
 * hasn't been revoked (password reset bumps sessionVersion).
 */
export async function getAuth(): Promise<AuthContext | null> {
  const jar = await cookies();
  const claims = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!claims) return null;
  await connectDb();
  const user = await User.findById(claims.sub).select("name email business sessionVersion").lean();
  if (!user || String(user.business) !== claims.bid || (user.sessionVersion ?? 0) !== claims.sv) return null;
  return { userId: claims.sub, businessId: claims.bid, name: user.name, email: user.email };
}
