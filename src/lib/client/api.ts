"use client";

export class ClientError extends Error {
  constructor(
    message: string,
    public status: number,
    public fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

/** JSON fetch helper for the app's own API. Throws ClientError with field messages on failure. */
export async function api<T = unknown>(url: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(url, {
    method: init?.method ?? (init?.body === undefined ? "GET" : "POST"),
    headers: init?.body === undefined || init.body instanceof FormData ? undefined : { "Content-Type": "application/json" },
    body: init?.body === undefined ? undefined : init.body instanceof FormData ? init.body : JSON.stringify(init.body),
    credentials: "same-origin",
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string; fields?: Record<string, string> };
  if (res.status === 401 && typeof window !== "undefined" && !url.startsWith("/api/auth")) {
    // Session expired: a full reload clears all cached data before signing in again.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
  }
  if (!res.ok) throw new ClientError(data.error ?? "Something went wrong", res.status, data.fields ?? {});
  return data as T;
}

export const fetcher = <T,>(url: string) => api<T>(url);

/** Opens a PDF from the API and starts a download, or opens it for printing. */
export async function openPdf(url: string, mode: "download" | "print" | "view", filename = "document.pdf") {
  if (mode === "download") {
    const a = document.createElement("a");
    a.href = `${url}?download=1`;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return;
  }
  if (mode === "view") {
    window.open(url, "_blank", "noopener");
    return;
  }
  const res = await fetch(url, { credentials: "same-origin" });
  if (!res.ok) throw new ClientError("Couldn't prepare the PDF", res.status);
  const blobUrl = URL.createObjectURL(await res.blob());
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  frame.src = blobUrl;
  frame.onload = () => {
    try {
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
    } catch {
      window.open(blobUrl, "_blank");
    }
    setTimeout(() => {
      frame.remove();
      URL.revokeObjectURL(blobUrl);
    }, 60_000);
  };
  document.body.appendChild(frame);
}
