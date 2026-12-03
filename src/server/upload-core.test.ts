import assert from "node:assert/strict";
import test from "node:test";
import { parsePhotoKey, photoKey, PHOTO_REF_RE, sniffImage } from "./upload-core.ts";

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

const U = "0f8fad5b-d9cb-469f-a165-70867728950e";
const H = "7c9e6679-7425-40de-944b-e07fc1f90ae7";

test("photo keys: household photos by household, avatars by user", () => {
  const owner = { householdId: H, userId: "user_Ab12" };
  assert.equal(photoKey("receipts", owner, U, "jpeg"), `h/${H}/receipts/${U}.jpeg`);
  assert.equal(photoKey("avatars", owner, U, "png"), `u/user_Ab12/avatars/${U}.png`);
  assert.deepEqual(parsePhotoKey(`h/${H}/receipts/${U}.jpeg`), { scope: "household", id: H });
  assert.deepEqual(parsePhotoKey(`u/user_Ab12/avatars/${U}.png`), { scope: "user", id: "user_Ab12" });
});

test("photo keys: anything else is refused", () => {
  for (const bad of [
    `h/${H}/avatars/${U}.jpeg`,
    `u/x/receipts/${U}.jpeg`,
    `h/${H}/receipts/${U}.svg`,
    `h/${H}/receipts/../${U}.jpeg`,
    `h/${H}/receipts/not-a-uuid.jpeg`,
    `x/${H}/receipts/${U}.jpeg`,
  ]) assert.equal(parsePhotoKey(bad), null, bad);
});

test("photo refs are app paths only", () => {
  assert.ok(PHOTO_REF_RE.test(`/api/v1/files/h/${H}/assets/${U}.webp`));
  assert.ok(!PHOTO_REF_RE.test(`https://evil.example/api/v1/files/h/${H}/assets/${U}.webp`));
  assert.ok(!PHOTO_REF_RE.test(`/api/v1/files/h/${H}/assets/${U}.webp?x=1`));
});
