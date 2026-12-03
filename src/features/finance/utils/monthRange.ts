/** [start, end) of a calendar month on the device clock, as ISO timestamps. */
export function monthRange(month: string) {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return {
    from: new Date(y, m - 1, 1).toISOString(),
    to: new Date(y, m, 1).toISOString(),
  };
}
