import assert from "node:assert/strict";
import test from "node:test";
import { sniffImage } from "./upload-core.ts";

const bytes = (...xs: (number | string)[]) =>
  new Uint8Array(xs.flatMap((x) => (typeof x === "string" ? [...x].map((c) => c.charCodeAt(0)) : [x])));

test("recognises JPEG, PNG and WebP by their magic bytes", () => {
  assert.equal(sniffImage(bytes(0xff, 0xd8, 0xff, 0xe0))?.type, "image/jpeg");
  assert.equal(sniffImage(bytes(0x89, "PNG", 0x0d, 0x0a, 0x1a, 0x0a, 0))?.type, "image/png");
  assert.equal(sniffImage(bytes("RIFF", 0, 0, 0, 0, "WEBP"))?.ext, "webp");
});

test("rejects anything else, whatever its name says", () => {
  assert.equal(sniffImage(bytes("<svg xmlns")), null);
  assert.equal(sniffImage(bytes("<html>")), null);
  assert.equal(sniffImage(new Uint8Array()), null);
});
