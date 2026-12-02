/** Photo kinds the app uploads; each becomes a folder in the blob store. */
export const UPLOAD_KINDS = ["avatars", "receipts", "assets", "recipes", "food", "memories"] as const;
export type UploadKind = (typeof UPLOAD_KINDS)[number];

/** The client shrinks photos to about 300 KB; this is a ceiling for odd cases (PNG screenshots). */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

const TYPES = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;

/**
 * Image type from the file's first bytes, not from its name or the browser's claim, so only real JPEG,
 * PNG and WebP files are stored (no HTML or SVG served from our blob URLs).
 */
export function sniffImage(b: Uint8Array): { ext: keyof typeof TYPES; type: string } | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpeg", type: TYPES.jpeg };
  if (b.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((x, i) => b[i] === x)) {
    return { ext: "png", type: TYPES.png };
  }
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (b.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { ext: "webp", type: TYPES.webp };
  return null;
}
