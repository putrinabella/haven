"use client";
import { useBaseAction } from "./use-base-action";

/**
 * Create and update for one resource, for <FormSheet onSubmit>. Both reject on failure, so the sheet
 * stays open and shows the API's errors next to each field.
 *
 *   const form = useBillsForm();
 *   <FormSheet onSubmit={ed.item ? form.update(ed.item.id) : form.create} ... />
 */
export function useBaseForm<Input, R = unknown>({
  service,
  refresh = [],
  messages = {},
}: {
  service: {
    create: (body: Input) => Promise<R>;
    update: (id: string, body: Partial<Input>) => Promise<R>;
  };
  refresh?: readonly string[];
  messages?: { create?: string | null; update?: string | null };
}) {
  const create = useBaseAction({
    mutationFn: (body: Input) => service.create(body),
    refresh,
    message: messages.create === undefined ? "Saved" : messages.create,
  });
  const update = useBaseAction({
    mutationFn: ({ id, body }: { id: string; body: Partial<Input> }) =>
      service.update(id, body),
    refresh,
    message: messages.update === undefined ? "Saved" : messages.update,
  });
  return {
    create: (body: unknown) => create(body as Input),
    update: (id: string) => (body: unknown) =>
      update({ id, body: body as Partial<Input> }),
    /** Create when there is no id yet, else update. */
    save: (id: string | null | undefined, body: unknown) =>
      id ? update({ id, body: body as Partial<Input> }) : create(body as Input),
    isPending: create.isPending || update.isPending,
  };
}
