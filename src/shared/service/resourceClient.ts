import { apiFetch } from "./apiFetch";
import { buildQueryString } from "./queryBuilder";
import type { ApiResponse } from "../types/common";

export type WriteMethod = "POST" | "PUT" | "PATCH" | "DELETE";

/**
 * Plain REST calls to /api/v1 that unwrap the `{ meta, data }` envelope. Services are built on it
 * (createCrudService); components and hooks never call it directly.
 */
export const resourceClient = {
  get: async <T>(path: string, params?: Record<string, unknown>) =>
    (
      await apiFetch<ApiResponse<T>>(
        `/api/v1${path}${buildQueryString(params)}`,
      )
    ).data,

  send: async <T>(method: WriteMethod, path: string, body?: unknown) => {
    const json = await apiFetch<ApiResponse<T> | null>(`/api/v1${path}`, {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return (json?.data ?? null) as T;
  },
};
