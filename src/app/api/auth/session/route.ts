import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/session";

export async function GET() {
  try {
    const auth = await getAuth();
    if (!auth) return NextResponse.json({ user: null }, { status: 401 });
    return NextResponse.json({ user: { id: auth.userId, name: auth.name, email: auth.email, businessId: auth.businessId } });
  } catch {
    return NextResponse.json({ user: null, error: "Session check failed" }, { status: 500 });
  }
}
