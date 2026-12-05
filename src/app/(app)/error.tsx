"use client";

import { Button } from "@/components/ui/button";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="rounded-panel border border-late/30 bg-late-soft p-6">
      <h1 className="text-lg font-semibold text-late">This page couldn&apos;t load</h1>
      <p className="mt-1 text-sm text-late">Something failed while loading. Your data is safe.</p>
      <Button variant="secondary" className="mt-4" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
