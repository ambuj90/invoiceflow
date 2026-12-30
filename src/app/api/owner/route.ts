import { z } from "zod";
import { ApiError, open, parseBody } from "@/lib/api";
import { endOwnerSession, ownerPageEnabled, startOwnerSession } from "@/lib/server/owner";

export const POST = open(async (req) => {
  if (!ownerPageEnabled()) throw new ApiError(404, "Not found");
  const { key } = await parseBody(req, z.object({ key: z.string().trim().max(200) }));
  if (!(await startOwnerSession(key))) {
    await new Promise((r) => setTimeout(r, 800));
    throw new ApiError(403, "Key सही नहीं है");
  }
  return { ok: true };
});

export const DELETE = open(async () => {
  await endOwnerSession();
  return { ok: true };
});
