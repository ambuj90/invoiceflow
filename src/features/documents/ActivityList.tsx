"use client";

import useSWR from "swr";
import { fetcher } from "@/lib/client/api";
import { Skeleton } from "@/components/ui/misc";

interface Activity {
  id: string;
  summary: string;
  createdAt: string;
}

const fmt = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export function ActivityList({ entityId }: { entityId: string }) {
  const { data } = useSWR<Activity[]>(`/api/activity?entity=${entityId}`, fetcher);
  if (!data) return <Skeleton className="h-16 w-full" />;
  if (!data.length) return <p className="text-sm text-ink-faint">Nothing recorded yet.</p>;
  return (
    <ol className="relative space-y-3 border-l border-line pl-4">
      {data.slice(0, 8).map((a) => (
        <li key={a.id} className="relative">
          <span className="absolute top-1.5 -left-[21px] size-2.5 rounded-full border-2 border-white bg-ink-faint" aria-hidden />
          <p className="text-sm">{a.summary}</p>
          <p className="text-xs text-ink-faint">{fmt.format(new Date(a.createdAt))}</p>
        </li>
      ))}
    </ol>
  );
}
