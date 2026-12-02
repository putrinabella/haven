import test from "node:test";
import assert from "node:assert/strict";
import { moneyDisplay, moneyParse } from "./money-input.ts";

test("dots typed as thousands separators are not decimals", () => {
  assert.equal(moneyParse("50.000"), "50000");
  assert.equal(moneyParse("1.250.000"), "1250000");
  assert.equal(moneyParse("Rp 1.250.000"), "1250000");
});

test("a comma starts decimals, at most two digits", () => {
  assert.equal(moneyParse("12.500,5"), "12500.5");
  assert.equal(moneyParse("12.500,505"), "12500.50");
  assert.equal(moneyParse("12500,"), "12500.");
});

test("display groups thousands and keeps a typed comma", () => {
  assert.equal(moneyDisplay("1250000"), "1.250.000");
  assert.equal(moneyDisplay("12500.5"), "12.500,5");
  assert.equal(moneyDisplay("12500."), "12.500,");
  assert.equal(moneyDisplay("-45000"), "-45.000");
  assert.equal(moneyDisplay(""), "");
});

test("display and parse round-trip", () => {
  for (const v of ["0", "999", "1000", "1250000", "12500.50"])
    assert.equal(moneyParse(moneyDisplay(v)), v);
});
