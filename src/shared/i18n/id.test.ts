import assert from "node:assert/strict";
import test from "node:test";
import { ID } from "./id.ts";

test("every Indonesian string keeps the placeholders of its English key", () => {
  const slots = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();
  for (const [en, id] of Object.entries(ID)) assert.deepEqual(slots(id), slots(en), en);
});

test("no entry is empty", () => {
  for (const [en, id] of Object.entries(ID)) assert.ok(id.trim(), en);
});
