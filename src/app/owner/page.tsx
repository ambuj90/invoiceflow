import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connectDb } from "@/lib/db";
import { isOwner, ownerPageEnabled } from "@/lib/server/owner";
import { listUsers } from "@/lib/server/user-list";
import { OwnerLogin } from "@/features/owner/OwnerLogin";
import { UserList } from "@/features/owner/UserList";

export const metadata: Metadata = { title: "Users", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** The owner's own list of who signed up. Needs OWNER_KEY; customers' accounts can't open it. */
export default async function OwnerPage() {
  if (!ownerPageEnabled()) notFound();
  if (!(await isOwner())) return <OwnerLogin />;
  await connectDb();
  // eslint-disable-next-line react-hooks/purity -- rendered per request on the server
  return <UserList {...await listUsers()} now={Date.now()} />;
}
