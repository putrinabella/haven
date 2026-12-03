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

/**
 * Photos are private. A stored photo is referenced by an app path, `/api/v1/files/<key>`, which only
 * serves it to people allowed to see it:
 * - `h/<householdId>/<kind>/<uuid>.<ext>`: household photos, for members of that household.
 * - `u/<userId>/avatars/<uuid>.<ext>`: avatars, for the user and anyone sharing a household with them.
 * The blob itself lives at `haven/<key>` in the store.
 */
export const FILES_PATH = "/api/v1/files/";
export const BLOB_ROOT = "haven/";

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const OWNER = "[A-Za-z0-9_-]{1,64}";
const HOUSEHOLD_KINDS = UPLOAD_KINDS.filter((k) => k !== "avatars").join("|");
const KEY = `(?:h/(${OWNER})/(?:${HOUSEHOLD_KINDS})|u/(${OWNER})/avatars)/${UUID}\\.(?:jpeg|png|webp)`;
const KEY_RE = new RegExp(`^${KEY}$`);

/** A photo field value: one of our private photo paths. */
export const PHOTO_REF_RE = new RegExp(`^${FILES_PATH.replace(/\//g, "\\/")}${KEY}$`);

export type PhotoOwner = { scope: "household"; id: string } | { scope: "user"; id: string };

export function photoKey(kind: UploadKind, owner: { householdId: string; userId: string }, name: string, ext: string) {
  return kind === "avatars" ? `u/${owner.userId}/avatars/${name}.${ext}` : `h/${owner.householdId}/${kind}/${name}.${ext}`;
}

/** Who may see the photo with this key, or null when the key is not one we create. */
export function parsePhotoKey(key: string): PhotoOwner | null {
  const m = KEY_RE.exec(key);
  if (!m) return null;
  return m[1] ? { scope: "household", id: m[1] } : { scope: "user", id: m[2]! };
}
