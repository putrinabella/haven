import { ApiError } from "./apiFetch";
import { resourceClient, type WriteMethod } from "./resourceClient";
import type { Paginated, PaginatedParams } from "../types/common";

/**
 * Typed client for one REST resource under /api/v1:
 *   GET /x  GET /x?page&size  GET /x/{id}  POST /x  PATCH /x/{id}  DELETE /x/{id}
 * plus `get` / `action` for its sub-routes (GET /x/history, POST /x/{id}/pay ...).
 *
 *   export const billsService = {
 *     ...createCrudService<Bill, BillInput>("/finance/bills"),
 *     pay: (id: string, body: PayInput) => billsService.action("POST", `/${id}/payments`, body),
 *   };
 *
 * No Next fetch cache here: the data is per household, so caching belongs to TanStack Query.
 */
export function createCrudService<T, Input = Partial<T>>(basePath: string) {
  const item = (id: string) => `/${encodeURIComponent(id)}`;
  const get = <R>(sub = "", params?: Record<string, unknown>) =>
    resourceClient.get<R>(`${basePath}${sub}`, params);
  const action = <R = unknown>(method: WriteMethod, sub = "", body?: unknown) =>
    resourceClient.send<R>(method, `${basePath}${sub}`, body);

  return {
    basePath,
    /** The whole collection (or whatever object the endpoint returns, via `R`). */
    getAll: <R = T[]>(params?: Record<string, unknown>) => get<R>("", params),
    getPaginated: (params: PaginatedParams = { page: 1, size: 20 }) =>
      get<Paginated<T>>("", params),
    /** null only for 404; auth, validation and server errors still throw. */
    async getDetail<R = T>(id: string): Promise<R | null> {
      try {
        return await get<R>(item(id));
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) return null;
        throw e;
      }
    },
    create: <R = T>(body: Input) => action<R>("POST", "", body),
    update: <R = T>(id: string, body: Partial<Input>) =>
      action<R>("PATCH", item(id), body),
    delete: (id: string) => action<void>("DELETE", item(id)),
    get,
    action,
  };
}

export type CrudService<T, Input = Partial<T>> = ReturnType<
  typeof createCrudService<T, Input>
>;
