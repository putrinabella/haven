import { apiFetch } from "./apiFetch";
import { buildQueryString } from "./queryBuilder";
import type { ApiResponse } from "../types/common";

/**
 * Small helpers over apiFetch for screens that call non-CRUD endpoints (dashboards, actions).
 * They unwrap the `{ meta, data }` envelope and return `data`.
 */
export const api = {
  get: async <T>(path: string, params?: Record<string, unknown>) =>
    (
      await apiFetch<ApiResponse<T>>(
        `/api/v1${path}${buildQueryString(params)}`,
      )
    ).data,

  send: async <T>(
    method: "POST" | "PUT" | "PATCH" | "DELETE",
    path: string,
    body?: unknown,
  ) => {
    const json = await apiFetch<ApiResponse<T> | null>(`/api/v1${path}`, {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return (json?.data ?? null) as T;
  },
};
