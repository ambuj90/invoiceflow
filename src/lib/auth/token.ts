import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "if_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionClaims {
  sub: string; // user id
  bid: string; // business id
  sv: number; // session version
}

function secretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must be set to a random string of at least 32 characters.");
  }
  return new TextEncoder().encode(secret);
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
