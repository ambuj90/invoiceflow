import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/features/auth/LoginForm";
import { demoLoginEnabled } from "@/lib/server/demo";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm demoEnabled={demoLoginEnabled()} />
    </Suspense>
  );
}
