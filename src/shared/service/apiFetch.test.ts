import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { apiFetch, ApiError, isOfflineError } from "./apiFetch.ts";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const mockFetch = (res: Response) => {
  globalThis.fetch = (async () => res) as typeof fetch;
};

test("returns parsed JSON on success", async () => {
  mockFetch(Response.json({ data: 1 }));
  assert.deepEqual(await apiFetch("/x"), { data: 1 });
});

test("throws ApiError with server message and status", async () => {
  mockFetch(Response.json({ meta: { message: "nope" } }, { status: 403 }));
  await assert.rejects(apiFetch("/x"), (e: unknown) => e instanceof ApiError && e.status === 403 && e.message === "nope");
});

test("non-JSON error body (e.g. 502 HTML) still yields ApiError, not a SyntaxError", async () => {
  mockFetch(new Response("<html>bad gateway</html>", { status: 502 }));
  await assert.rejects(apiFetch("/x"), (e: unknown) => e instanceof ApiError && e.status === 502);
});

const setOnline = (onLine: boolean) =>
  Object.defineProperty(globalThis, "navigator", { value: { onLine }, configurable: true });

test("offline: a write is refused at once with the offline error, without calling fetch", async () => {
  let called = false;
  globalThis.fetch = (async () => ((called = true), Response.json({}))) as typeof fetch;
  setOnline(false);
  try {
    await assert.rejects(apiFetch("/x", { method: "POST", body: "{}" }), (e: unknown) => isOfflineError(e));
    assert.equal(called, false);
  } finally {
    setOnline(true);
  }
});

test("a write whose request never gets through becomes the offline error", async () => {
  globalThis.fetch = (async () => {
    throw new TypeError("Failed to fetch");
  }) as typeof fetch;
  await assert.rejects(apiFetch("/x", { method: "PATCH", body: "{}" }), (e: unknown) => isOfflineError(e));
});

test("a read that fails on the network keeps its original error (queries retry and pause on their own)", async () => {
  globalThis.fetch = (async () => {
    throw new TypeError("Failed to fetch");
  }) as typeof fetch;
  await assert.rejects(apiFetch("/x"), (e: unknown) => e instanceof TypeError);
});
