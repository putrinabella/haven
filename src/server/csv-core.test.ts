import assert from "node:assert/strict";
import test from "node:test";
import { csvCell, localParts, toCsv } from "./csv-core.ts";

test("quotes commas, quotes and newlines", () => {
  assert.equal(csvCell('Nasi "uduk", 2x'), '"Nasi ""uduk"", 2x"');
  assert.equal(csvCell("a\nb"), '"a\nb"');
  assert.equal(csvCell(null), "");
});

test("neutralises formulas but keeps negative numbers", () => {
  assert.equal(csvCell("=HYPERLINK(1)"), "'=HYPERLINK(1)");
  assert.equal(csvCell("@sum"), "'@sum");
  assert.equal(csvCell("-12500.00"), "-12500.00");
  assert.equal(csvCell(-5), "-5");
});

test("builds a BOM-prefixed CRLF file", () => {
  assert.equal(toCsv(["a", "b"], [[1, "x"]]), "﻿a,b\r\n1,x\r\n");
});

test("formats local date and time in a zone", () => {
  const at = new Date("2026-12-01T18:30:00Z");
  assert.deepEqual(localParts(at, "Asia/Jakarta"), { date: "2026-12-02", time: "01:30" });
  assert.deepEqual(localParts(at, "UTC"), { date: "2026-12-01", time: "18:30" });
});
