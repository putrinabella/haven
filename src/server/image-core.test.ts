import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { PHOTO_MAX_SIDE, toWebp } from "./image-core.ts";

test("turns a large JPEG into a smaller WebP within the size limit", async () => {
  const jpeg = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: "#c84" } })
    .jpeg({ quality: 95 })
    .withMetadata({ exif: { IFD0: { Copyright: "secret" } } })
    .toBuffer();
  const out = await toWebp(jpeg);
  assert.ok(out);
  const meta = await sharp(out).metadata();
  assert.equal(meta.format, "webp");
  assert.equal(Math.max(meta.width!, meta.height!), PHOTO_MAX_SIDE);
  assert.equal(meta.exif, undefined);
  assert.ok(out.length < jpeg.length);
});

test("keeps small images their size and applies EXIF orientation", async () => {
  // 200x100 stored, orientation 6 = rotate 90° to display.
  const png = await sharp({ create: { width: 200, height: 100, channels: 4, background: "#0000" } })
    .png()
    .withMetadata({ orientation: 6 })
    .toBuffer();
  const meta = await sharp((await toWebp(png))!).metadata();
  assert.deepEqual([meta.width, meta.height], [100, 200]);
});

test("returns null for bytes that are not an image", async () => {
  assert.equal(await toWebp(new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'/>")), null);
  assert.equal(await toWebp(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])), null);
});
