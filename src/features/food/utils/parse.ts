/** "Ayam - 500 g" lines <-> [{name, quantity}]. */
export const parseIngredients = (text: unknown) =>
  String(text ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [name, ...rest] = l.split(/\s+[-–]\s+/);
      return {
        name: name!.slice(0, 120),
        quantity: rest.join(" - ").slice(0, 60) || null,
      };
    });
export const ingredientsText = (
  list: { name: string; quantity: string | null }[],
) =>
  list
    .map((g) => (g.quantity ? `${g.name} - ${g.quantity}` : g.name))
    .join("\n");

/** Ratings come from selects as strings. */
export const numberify = (v: Record<string, unknown>, keys: string[]) => {
  const out = { ...v };
  for (const k of keys)
    if (out[k] !== null && out[k] !== undefined) out[k] = Number(out[k]);
  return out;
};
