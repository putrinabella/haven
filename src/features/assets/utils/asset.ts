import qrcode from "qrcode-generator";

/** Numbers from inputs, and the optional "record as expense" block the API expects. */
export function toAssetBody(v: Record<string, unknown>) {
  const { recordExpense, accountId, categoryId, ...rest } = v;
  for (const k of ["warrantyMonths", "serviceIntervalMonths"])
    if (rest[k] !== undefined && rest[k] !== null) rest[k] = Number(rest[k]);
  return recordExpense && accountId && categoryId
    ? { ...rest, expense: { accountId, categoryId, scope: "household" } }
    : rest;
}

/** What a printed label encodes: a link that opens the asset in the app. */
export const labelUrl = (code: string) =>
  `${window.location.origin}/assets?code=${code}`;

/** QR code as an SVG path (one 1x1 square per dark module), with a 2-module quiet zone. */
export function qrSvgPath(text: string) {
  const q = qrcode(0, "M");
  q.addData(text);
  q.make();
  const n = q.getModuleCount();
  let d = "";
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      if (q.isDark(r, c)) d += `M${c + 2} ${r + 2}h1v1h-1z`;
  return { d, size: n + 4 };
}
