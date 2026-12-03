import sharp from "sharp";

/** Longest side kept for stored photos; the client already shrinks to this, the server enforces it. */
export const PHOTO_MAX_SIDE = 1600;
export const WEBP_QUALITY = 80;

/**
 * Re-encodes an uploaded photo as WebP: turned upright from its EXIF orientation, shrunk to at most
 * 1600 px a side, and stripped of metadata (EXIF, including GPS location, is not kept). Returns null
 * when the bytes are not a decodable image.
 */
export async function toWebp(input: Uint8Array): Promise<Buffer | null> {
  try {
    return await sharp(input, { failOn: "error", limitInputPixels: 50_000_000 })
      .rotate()
      .resize(PHOTO_MAX_SIDE, PHOTO_MAX_SIDE, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: WEBP_QUALITY })
      .toBuffer();
  } catch {
    return null;
  }
}
