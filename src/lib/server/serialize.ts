import type { Types } from "mongoose";

/** yyyy-mm-dd for date-only fields (stored as UTC midnight). */
export function toIsoDate(d: Date | string | null | undefined): string {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

/** Parses yyyy-mm-dd as UTC midnight so dates never shift with the server's time zone. */
export function fromIsoDate(s: string): Date {
  return new Date(`${s}T00:00:00.000Z`);
}

type Plain = Record<string, unknown>;

/** Converts a lean Mongo document into JSON-friendly output: _id → id, ObjectIds → strings. */
export function clean<T extends Plain>(doc: T & { _id?: Types.ObjectId | string }): Plain {
  const out: Plain = {};
  for (const [key, value] of Object.entries(doc)) {
    if (key === "__v" || key === "passwordHash") continue;
    const k = key === "_id" ? "id" : key;
    out[k] = convert(value);
  }
  return out;
}

function convert(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(convert);
  if (typeof value === "object") {
    const v = value as { _bsontype?: string; toHexString?: () => string };
    if (v._bsontype === "ObjectId" && v.toHexString) return v.toHexString();
    return clean(value as Plain);
  }
  return value;
}
