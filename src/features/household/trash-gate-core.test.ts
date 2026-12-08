import test from "node:test";
import assert from "node:assert/strict";
import { GATE_QUESTIONS, isCorrect, mathQuestion, mathQuestions } from "./trash-gate-core.ts";

/** A repeatable random source for the tests. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2 ** 31;
    return s / 2 ** 31;
  };
}

test("every sum is small, whole and its answer matches the text", () => {
  const rand = seeded(7);
  for (let i = 0; i < 2000; i++) {
    const q = mathQuestion(rand);
    const [a, op, b] = q.text.split(" ");
    const x = Number(a);
    const y = Number(b);
    const expected = op === "+" ? x + y : op === "−" ? x - y : x * y;
    assert.equal(q.answer, expected, q.text);
    assert.ok(q.answer >= 1 && q.answer <= 81, q.text);
  }
});

test("a run has five different questions", () => {
  const qs = mathQuestions(GATE_QUESTIONS, seeded(42));
  assert.equal(qs.length, 5);
  assert.equal(new Set(qs.map((q) => q.text)).size, 5);
});

test("answers are checked strictly", () => {
  const q = { text: "7 × 8", answer: 56 };
  assert.equal(isCorrect(q, "56"), true);
  assert.equal(isCorrect(q, " 56 "), true);
  assert.equal(isCorrect(q, "55"), false);
  assert.equal(isCorrect(q, ""), false);
  assert.equal(isCorrect(q, "56.0"), false);
  assert.equal(isCorrect(q, "5 6"), false);
  assert.equal(isCorrect(q, "fifty-six"), false);
});
