import type { ApiResponse } from "../types/common";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "";

export class ApiError extends Error {
  readonly status: number;
  /** Stable machine-readable code from the API envelope ("forbidden", "validation_failed", ...). */
  readonly code?: string;
  /** Quote this when reporting a problem; it matches the server log line. */
  readonly requestId?: string;
  readonly fieldErrors?: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    details: {
      code?: string;
      requestId?: string;
      fieldErrors?: Record<string, string[]>;
    } = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = details.code;
    this.requestId = details.requestId;
    this.fieldErrors = details.fieldErrors;
  }
}

/** English key: the toast, forms and quick add translate it when they show it (no i18n import here). */
export const OFFLINE_MESSAGE =
  "You're offline, so this wasn't saved. Try again once you're back online.";

const offlineError = () =>
  new ApiError(OFFLINE_MESSAGE, 0, {
    code: "offline",
  });

/** True for the error a write gets while offline (see apiFetch). */
export const isOfflineError = (e: unknown) =>
  e instanceof ApiError && e.code === "offline";

/**
 * Browser-side fetch for the first-party /api/v1 endpoints (session cookie goes along automatically).
 * Server Components should query the database directly instead of calling their own API.
 */
export async function apiFetch<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const write = !!options?.method && options.method !== "GET";
  // Offline the app shows what it last loaded, read-only: refuse writes at once with a clear reason
  // instead of a spinner. status 0 + code "offline" marks it for forms and toasts.
  if (write && typeof navigator !== "undefined" && navigator.onLine === false)
    throw offlineError();

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options?.headers || {}),
      },
    });
  } catch (e) {
    // The phone says it is online but the request never got through (weak signal, captive Wi-Fi).
    if (write) throw offlineError();
    throw e;
  }

  // Error responses (502 pages, 204, proxies) are not always JSON: never let parsing mask the status.
  const json = (await res.json().catch(() => null)) as Partial<
    ApiResponse<unknown>
  > | null;

  if (!res.ok) {
    throw new ApiError(
      json?.meta?.message || `Request failed (${res.status})`,
      res.status,
      {
        code: json?.meta?.errorCode,
        requestId: json?.meta?.requestId,
        fieldErrors: json?.errors?.fieldErrors,
      },
    );
  }

  return json as T;
}
