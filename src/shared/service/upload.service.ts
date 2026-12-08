import { ApiError } from "./apiFetch";

/**
 * REST client for /uploads. Multipart, so it can't go through the JSON resourceClient; it still
 * reads the same `{ meta, data }` envelope and throws the same ApiError.
 */
export const uploadService = {
  /** Stores an image; returns the private app path (`/api/v1/files/…`) to save on the row. */
  async upload(file: Blob, kind: string): Promise<string> {
    const body = new FormData();
    body.append("file", file, "photo.jpg");
    const res = await fetch(
      `/api/v1/uploads?kind=${encodeURIComponent(kind)}`,
      {
        method: "POST",
        body,
      },
    );
    const json = (await res.json().catch(() => null)) as {
      data?: { url: string };
      meta?: { message?: string; errorCode?: string };
    } | null;
    if (!res.ok || !json?.data?.url)
      throw new ApiError(
        json?.meta?.message || `Upload failed (${res.status})`,
        res.status,
        { code: json?.meta?.errorCode },
      );
    return json.data.url;
  },
};
