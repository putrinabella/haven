import { ApiError } from "@/shared/service/apiFetch";

/** Fetches a file from the API and saves it, so a failure shows a toast instead of a broken download. */
async function download(path: string) {
  const res = await fetch(`/api/v1${path}`, { cache: "no-store" });
  if (!res.ok) {
    const json = (await res.json().catch(() => null)) as {
      meta?: { message?: string };
    } | null;
    throw new ApiError(
      json?.meta?.message || `Download failed (${res.status})`,
      res.status,
    );
  }
  const name =
    /filename="([^"]+)"/.exec(
      res.headers.get("content-disposition") ?? "",
    )?.[1] ?? "haven-export";
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement("a"), {
    href: url,
    download: name,
  });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** REST client for /export: files saved to the device, not JSON. */
export const exportService = { download };
