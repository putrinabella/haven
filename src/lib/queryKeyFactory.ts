/**
 * Query keys for one resource. Every key starts with the module ("finance"), so a save can refresh a
 * whole module with one `invalidateQueries({ queryKey: ["finance"] })`, plus Home, which summarises
 * every module.
 *
 *   const keys = createQueryKeys("finance", "bills");
 *   keys.all            -> ["finance", "bills"]
 *   keys.list({ month }) -> ["finance", "bills", "list", { month }]
 *   keys.detail(id)     -> ["finance", "bills", "detail", id]
 *   keys.custom("history", { size }) -> ["finance", "bills", "history", { size }]
 */
export function createQueryKeys<M extends string, R extends string>(
  module: M,
  resource: R,
) {
  const all = [module, resource] as const;
  const withParams = <K extends readonly unknown[]>(key: K, params?: object) =>
    params ? ([...key, params] as const) : key;
  return {
    module,
    all,
    list: (params?: object) => withParams([...all, "list"] as const, params),
    detail: (id: string) => [...all, "detail", id] as const,
    custom: (name: string, params?: object) =>
      withParams([...all, name] as const, params),
  };
}

export type QueryKeys = ReturnType<typeof createQueryKeys>;
