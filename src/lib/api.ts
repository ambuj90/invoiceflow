import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { ZodError, type ZodType } from "zod";
import mongoose from "mongoose";
import { connectDb } from "./db";
import { getAuth, type AuthContext } from "./auth/session";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export const notFound = (what = "Record") => new ApiError(404, `${what} not found`);
export const badRequest = (message: string, fields?: Record<string, string>) => new ApiError(400, message, fields);

type RouteParams = { params: Promise<Record<string, string>> };
type Handler<Ctx> = (req: NextRequest, ctx: Ctx & { params: Record<string, string> }) => Promise<Response | unknown>;

function zodFields(err: ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_";
    fields[key] ??= issue.message;
  }
  return fields;
}

function toResponse(err: unknown): NextResponse {
  if (err instanceof ApiError) {
    return NextResponse.json({ error: err.message, fields: err.fields }, { status: err.status });
  }
  if (err instanceof ZodError) {
    return NextResponse.json({ error: "Please check the highlighted fields", fields: zodFields(err) }, { status: 422 });
  }
  if (err instanceof mongoose.Error.CastError) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  if (typeof err === "object" && err && (err as { code?: number }).code === 11000) {
    return NextResponse.json({ error: "That value is already in use" }, { status: 409 });
  }
  console.error("[api] unexpected error", err);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

function wrapResult(result: unknown): Response {
  if (result instanceof Response) return result;
  return NextResponse.json(result ?? { ok: true });
}

/** Route handler for signed-in users. Every query inside must be scoped to ctx.auth.businessId. */
export function authed(handler: Handler<{ auth: AuthContext }>) {
  return async (req: NextRequest, route: RouteParams) => {
    try {
      const auth = await getAuth();
      if (!auth) throw new ApiError(401, "Please sign in to continue");
      const params = route?.params ? await route.params : {};
      return wrapResult(await handler(req, { auth, params }));
    } catch (err) {
      return toResponse(err);
    }
  };
}

/** Route handler that doesn't need a session (sign-in, public share links). */
export function open(handler: Handler<object>) {
  return async (req: NextRequest, route: RouteParams) => {
    try {
      await connectDb();
      const params = route?.params ? await route.params : {};
      return wrapResult(await handler(req, { params }));
    } catch (err) {
      return toResponse(err);
    }
  };
}

/** Parses a JSON body against a schema; malformed JSON becomes a 400. */
export async function parseBody<T>(req: NextRequest, schema: ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw badRequest("Request body must be valid JSON");
  }
  return schema.parse(body);
}

export function clientIp(req: NextRequest): string {
  return (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim().slice(0, 64);
}
