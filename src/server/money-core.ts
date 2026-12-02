// Pure money-string rules (no framework imports). Money is a decimal STRING end to end; never a float.

/** numeric(15,2): up to 13 integer digits and 2 decimals. */
const MONEY_RE = /^-?\d{1,13}(\.\d{1,2})?$/;

export const isMoney = (v: unknown): v is string => typeof v === "string" && MONEY_RE.test(v);

export const isPositiveMoney = (v: unknown): v is string => isMoney(v) && !v.startsWith("-") && /[1-9]/.test(v);

export const isHexColor = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v);

export const isIconSlug = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9-]{1,40}$/.test(v);

/** Signed, non-zero: goal contributions (negative = withdrawal). */
export const isNonZeroMoney = (v: unknown): v is string => isMoney(v) && /[1-9]/.test(v);

/** Exact integer cents from a money string ("12.5" -> 1250n). Callers must validate with isMoney first. */
export function toCents(v: string): bigint {
  const neg = v.startsWith("-");
  const [whole = "0", frac = ""] = (neg ? v.slice(1) : v).split(".");
  const cents = BigInt(whole) * BigInt(100) + BigInt((frac + "00").slice(0, 2));
  return neg ? -cents : cents;
}

/** Inverse of toCents: 1250n -> "12.50". */
export function fromCents(c: bigint): string {
  const neg = c < BigInt(0);
  const abs = neg ? -c : c;
  const whole = abs / BigInt(100);
  const frac = String(abs % BigInt(100)).padStart(2, "0");
  return `${neg ? "-" : ""}${whole}.${frac}`;
}

/** Exact sum of money strings. */
export const sumMoney = (values: (string | null | undefined)[]): string =>
  fromCents(values.reduce<bigint>((s, v) => s + (v ? toCents(v) : BigInt(0)), BigInt(0)));
