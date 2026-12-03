"use client";
import { ApiError } from "@/shared/service/apiFetch";

export type UploadKind =
  "avatars" | "receipts" | "assets" | "recipes" | "food" | "memories";

const MAX_SIDE = 1600;
// High, because the server re-encodes to WebP; this only has to survive the upload.
const QUALITY = 0.9;

/**
 * Shrinks a camera photo (often 4-12 MB) to a JPEG of at most 1600 px a side, usually 300-600 KB, so it
 * uploads quickly on mobile data and stays under the server's limit. Orientation from EXIF is applied.
 * The server then stores it as WebP (see src/server/image-core.ts).
 */
export async function shrinkPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  }).catch(() => null);
  if (!bitmap) return file; // a format the browser cannot decode: let the server judge it
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.fillStyle = "#fff"; // transparent PNGs become white, not black, as JPEG
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const blob = await new Promise<Blob | null>((res) =>
    canvas.toBlob(res, "image/jpeg", QUALITY),
  );
  return blob ?? file;
}

/** Shrinks and uploads a photo; returns the private app path (`/api/v1/files/…`) to store on the row. */
export async function uploadPhoto(
  file: File,
  kind: UploadKind,
): Promise<string> {
  const body = new FormData();
  body.append("file", await shrinkPhoto(file), "photo.jpg");
  const res = await fetch(`/api/v1/uploads?kind=${kind}`, {
    method: "POST",
    body,
  });
  const json = (await res.json().catch(() => null)) as {
    data?: { url: string };
    meta?: { message?: string; errorCode?: string };
  } | null;
  if (!res.ok || !json?.data?.url) {
    throw new ApiError(
      json?.meta?.message || `Upload failed (${res.status})`,
      res.status,
      {
        code: json?.meta?.errorCode,
      },
    );
  }
  return json.data.url;
}
