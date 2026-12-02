import { put } from "@vercel/blob";
import { AppError, PayloadTooLargeError, ValidationError } from "@/server/errors";
import { defineRoute } from "@/server/route";
import { MAX_UPLOAD_BYTES, sniffImage, UPLOAD_KINDS, type UploadKind } from "@/server/upload-core";

/**
 * Stores one photo (multipart field `file`, `kind` in the query) in Vercel Blob and returns its URL,
 * which the client then saves on the row (avatarUrl, photoUrl, receiptUrl). The name is a random UUID,
 * so a URL cannot be guessed from another one.
 */
export const POST = defineRoute(
  { name: "uploads", auth: "household", rateLimit: { limit: 30, windowSeconds: 300 } },
  async ({ request }) => {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      throw new AppError(503, "uploads_disabled", "Photo upload is not set up (BLOB_READ_WRITE_TOKEN is missing)");
    }
    const kind = new URL(request.url).searchParams.get("kind") as UploadKind | null;
    if (!kind || !UPLOAD_KINDS.includes(kind)) {
      throw new ValidationError("Invalid upload", { kind: [`One of: ${UPLOAD_KINDS.join(", ")}`] });
    }
    const declared = Number(request.headers.get("content-length") ?? 0);
    if (declared > MAX_UPLOAD_BYTES + 64 * 1024) throw new PayloadTooLargeError();

    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) throw new ValidationError("Invalid upload", { file: ["A photo is required"] });
    if (file.size > MAX_UPLOAD_BYTES) throw new PayloadTooLargeError();

    const bytes = new Uint8Array(await file.arrayBuffer());
    const image = sniffImage(bytes);
    if (!image) throw new ValidationError("Invalid upload", { file: ["Only JPEG, PNG or WebP photos"] });

    const blob = await put(`haven/${kind}/${crypto.randomUUID()}.${image.ext}`, Buffer.from(bytes), {
      access: "public",
      addRandomSuffix: false,
      contentType: image.type,
      cacheControlMaxAge: 60 * 60 * 24 * 365,
    });
    return { url: blob.url };
  },
);
