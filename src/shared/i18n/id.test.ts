import assert from "node:assert/strict";
import test from "node:test";
import { EN_ONE } from "./en-one.ts";
import { ID } from "./id.ts";

test("every Indonesian string keeps the placeholders of its English key", () => {
  const slots = (s: string) =>
    [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();
  for (const [en, id] of Object.entries(ID))
    assert.deepEqual(slots(id), slots(en), en);
});

test("no entry is empty", () => {
  for (const [en, id] of Object.entries(ID)) assert.ok(id.trim(), en);
});

test("English singular forms keep their placeholders and belong to real UI strings", () => {
  const slots = (s: string) =>
    [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();
  for (const [many, one] of Object.entries(EN_ONE)) {
    assert.ok(many in ID, `not a translated UI string: ${many}`);
    if (!one.startsWith("every") && !one.startsWith("Every"))
      assert.deepEqual(slots(one), slots(many), many);
  }
});
