import mongoose from "mongoose";

// Unknown filter keys are dropped. Operator injection is prevented upstream:
// every request body is parsed by a Zod schema and query params are plain strings.
mongoose.set("strictQuery", true);

type Cache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
const globalCache = globalThis as unknown as { __mongoose?: Cache };
const cache: Cache = globalCache.__mongoose ?? { conn: null, promise: null };
globalCache.__mongoose = cache;

/** Opens (or reuses) the MongoDB connection. Safe to call in every request. */
export async function connectDb(): Promise<typeof mongoose> {
  if (cache.conn) return cache.conn;
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set. Copy .env.example to .env.local and fill it in.");
  cache.promise ??= mongoose.connect(uri, {
    dbName: process.env.MONGODB_DB || undefined,
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 8000,
  });
  try {
    cache.conn = await cache.promise;
  } catch (err) {
    cache.promise = null;
    throw err;
  }
  return cache.conn;
}
