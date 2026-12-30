"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, ClientError } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { useUi } from "@/components/ui/toast";

/** Opens the sample business straight from the landing page. */
export function DemoButton() {
  const router = useRouter();
  const { toast } = useUi();
  const [loading, setLoading] = useState(false);

  async function openDemo() {
    setLoading(true);
    try {
      await api("/api/auth/demo", { method: "POST" });
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      toast(err instanceof ClientError ? err.message : "Couldn't open the demo. Try again.", "error");
      setLoading(false);
    }
  }

  return (
    <Button variant="secondary" size="lg" onClick={openDemo} loading={loading}>
      Open the demo
    </Button>
  );
}
