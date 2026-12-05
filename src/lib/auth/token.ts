import { createHmac } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "if_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionClaims {
  sub: string; // user id
  bid: string; // business id
  sv: number; // session version
}

let cachedKey: Uint8Array | null = null;

/**
 * Key used to sign session cookies. Uses AUTH_SECRET when set. Otherwise it is
 * derived from MONGODB_URI (which is already a server-only secret) with
 * HMAC-SHA256, so a deployment works with just the database connection.
 * Setting AUTH_SECRET is still recommended: it lets you rotate sessions
 * without changing the database password.
 */
function secretKey(): Uint8Array {
  if (cachedKey) return cachedKey;
  const secret = process.env.AUTH_SECRET;
  if (secret) {
    if (secret.length < 32) throw new Error("AUTH_SECRET must be at least 32 characters long.");
    cachedKey = new TextEncoder().encode(secret);
  } else if (process.env.MONGODB_URI) {
    cachedKey = new Uint8Array(createHmac("sha256", process.env.MONGODB_URI).update("invoiceflow:session-key:v1").digest());
  } else {
    throw new Error("Set AUTH_SECRET (or at least MONGODB_URI) to sign sessions.");
  }
  return cachedKey;
}

export async function signSession(claims: SessionClaims): Promise<string> {
  return new SignJWT({ bid: claims.bid, sv: claims.sv })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .setIssuer("invoiceflow")
    .sign(secretKey());
}

/** Returns the claims of a valid token, or null for a missing, expired or tampered one. */
export async function verifySession(token: string | undefined): Promise<SessionClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { issuer: "invoiceflow", algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || typeof payload.bid !== "string") return null;
    return { sub: payload.sub, bid: payload.bid, sv: Number(payload.sv ?? 0) };
  } catch {
    return null;
  }
}
