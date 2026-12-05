/*
 * The "are you really sure?" gate before the trash is emptied for good: a run of small sums the
 * owner has to answer in a row. No I/O; tested in trash-gate-core.test.ts.
 */

export interface MathQuestion {
  /** As shown, e.g. "7 × 8". */
  text: string;
  answer: number;
}

/** How many questions in a row must be answered before the final button unlocks. */
export const GATE_QUESTIONS = 5;
/** Seconds the final "Erase for good" button stays locked after the last answer. */
export const GATE_FINAL_WAIT = 5;

type Rand = () => number;
const between = (rand: Rand, min: number, max: number) => min + Math.floor(rand() * (max - min + 1));

/** One sum: addition up to 20 + 20, subtraction that never goes below zero, or a times table. */
export function mathQuestion(rand: Rand = Math.random): MathQuestion {
  const kind = between(rand, 0, 2);
  if (kind === 0) {
    const a = between(rand, 3, 20);
    const b = between(rand, 3, 20);
    return { text: `${a} + ${b}`, answer: a + b };
  }
  if (kind === 1) {
    const a = between(rand, 11, 30);
    const b = between(rand, 2, a - 1);
    return { text: `${a} − ${b}`, answer: a - b };
  }
  const a = between(rand, 3, 9);
  const b = between(rand, 3, 9);
  return { text: `${a} × ${b}`, answer: a * b };
}

/** `count` different sums (no question repeats within one run). */
export function mathQuestions(count = GATE_QUESTIONS, rand: Rand = Math.random): MathQuestion[] {
  const out: MathQuestion[] = [];
  for (let guard = 0; out.length < count && guard < count * 50; guard++) {
    const q = mathQuestion(rand);
    if (!out.some((o) => o.text === q.text)) out.push(q);
  }
  return out;
}

/** Whether a typed answer is right: whole numbers only, spaces ignored. */
export function isCorrect(q: MathQuestion, typed: string): boolean {
  const clean = typed.trim();
  return /^-?\d+$/.test(clean) && Number(clean) === q.answer;
}
