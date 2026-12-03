import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Haven has no Server Actions: every write is a REST route wrapped in defineRoute (auth, household,
 * rate limit, zod validation). Each export of a "use server" module would be a public POST endpoint
 * that skips all of that, so this test fails as soon as one appears.
 */
export function isServerActionModule(source: string): boolean {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  return /^\s*["']use server["']/.test(code);
}

test("detector spots a use server module and ignores comments", () => {
  assert.equal(isServerActionModule(`"use server";\nexport async function a() {}`), true);
  assert.equal(isServerActionModule(`'use server'\nexport const b = 1;`), true);
  assert.equal(isServerActionModule(`// "use server"\nexport const c = 1;`), false);
  assert.equal(isServerActionModule(`export async function fine() {}`), false);
});

test('no "use server" modules in src/ (use a REST route with defineRoute instead)', () => {
  const offenders: string[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(ts|tsx)$/.test(e.name) && !e.name.endsWith(".test.ts")) {
        if (isServerActionModule(readFileSync(p, "utf8"))) offenders.push(p);
      }
    }
  };
  walk("src");
  assert.deepEqual(offenders, []);
});
