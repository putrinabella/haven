/*
 * Money is typed the Indonesian way: dots group thousands, a comma starts decimals
 * ("1.250.000" or "12.500,50"). The form keeps the API's form ("1250000", "12500.50").
 */
export function moneyDisplay(raw: string) {
  if (!raw) return "";
  const [int = "", dec] = raw.split(".");
  const neg = int.startsWith("-") ? "-" : "";
  const grouped = int.replace("-", "").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return neg + grouped + (dec === undefined ? "" : `,${dec}`);
}
export function moneyParse(text: string) {
  const [int = "", ...dec] = text.replace(/[^\d,-]/g, "").split(",");
  return dec.length ? `${int}.${dec.join("").slice(0, 2)}` : int;
}
