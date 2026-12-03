import { put } from "@vercel/blob";
import { AppError, PayloadTooLargeError, ValidationError } from "@/server/errors";
import { defineRoute } from "@/server/route";
import {
  BLOB_ROOT,
  FILES_PATH,
  MAX_UPLOAD_BYTES,
  photoKey,
  sniffImage,
  UPLOAD_KINDS,
  type UploadKind,
} from "@/server/upload-core";

/** True when a Blob store is connected: a store id (Vercel OIDC sign-in) or a read-write token. */
const blobConfigured = () => Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);

/**
 * Stores one photo (multipart field `file`, `kind` in the query) privately in Vercel Blob and returns
 * the app path that serves it (`/api/v1/files/…`), which the client saves on the row (avatarUrl,
 * photoUrl, receiptUrl). Only household members can open it; see the files route.
 */
export const POST = defineRoute(
  { name: "uploads", auth: "household", rateLimit: { limit: 30, windowSeconds: 300 } },
  async ({ request, user, household }) => {
    if (!blobConfigured()) {
      throw new AppError(503, "uploads_disabled", "Photo upload is not set up (no Vercel Blob store connected)");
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

    const key = photoKey(kind, { householdId: household.householdId, userId: user.id }, crypto.randomUUID(), image.ext);
    await put(BLOB_ROOT + key, Buffer.from(bytes), {
      access: "private",
      addRandomSuffix: false,
      contentType: image.type,
    });
    return { url: FILES_PATH + key };
  },
);
