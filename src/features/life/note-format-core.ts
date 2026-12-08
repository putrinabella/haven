/*
 * The small markup of formatted ("rich") notes. No I/O; tested in note-format-core.test.ts.
 *
 *   **bold**   *italic*   __underline__   ==highlight==
 *   "- " at a line start: bullet      "1. " at a line start: numbered
 *
 * Markers toggle a style on or off. Only the note editor writes this text (serializeRich), and it
 * escapes literal characters with a backslash (\* \\ \= \_ and "\- " / "1\. " at a line start), so any
 * text round-trips exactly. Plain notes never go through here: they are shown as typed.
 */

export type Mark = "b" | "i" | "u" | "hl";
/** A piece of text with the same styles. `marks` is in MARKS order. */
export interface Run {
  text: string;
  marks: Mark[];
}
export type Block = { type: "line"; runs: Run[] } | { type: "ul"; items: Run[][] } | { type: "ol"; items: Run[][] };
/** One line as the editor holds it: a paragraph line or a list item. */
export interface Line {
  kind: "p" | "ul" | "ol";
  runs: Run[];
}

/** Canonical order: markers at the same spot are written in this order. Italic last, so "**" + "*" reads back right. */
export const MARKS: Mark[] = ["b", "u", "hl", "i"];
const MARKER: Record<Mark, string> = { b: "**", u: "__", hl: "==", i: "*" };
const ESCAPABLE = new Set(["\\", "*", "_", "=", ".", "-"]);

const sameMarks = (a: Mark[], b: Mark[]) => a.length === b.length && a.every((m, i) => m === b[i]);

/** Joins neighbouring runs with the same styles and drops empty ones. */
export function mergeRuns(runs: Run[]): Run[] {
  const out: Run[] = [];
  for (const r of runs) {
    if (!r.text) continue;
    const marks = MARKS.filter((m) => r.marks.includes(m));
    const last = out[out.length - 1];
    if (last && sameMarks(last.marks, marks)) last.text += r.text;
    else out.push({ text: r.text, marks });
  }
  return out;
}

/* ---------- reading ---------- */

/** One line of rich text as styled runs. */
export function parseInline(line: string): Run[] {
  const on = new Set<Mark>();
  const runs: Run[] = [];
  let text = "";
  const flush = () => {
    if (text) runs.push({ text, marks: MARKS.filter((m) => on.has(m)) });
    text = "";
  };
  const toggle = (m: Mark) => {
    flush();
    if (on.has(m)) on.delete(m);
    else on.add(m);
  };
  for (let k = 0; k < line.length; ) {
    const c = line[k];
    const two = line.slice(k, k + 2);
    if (c === "\\" && k + 1 < line.length && ESCAPABLE.has(line[k + 1])) {
      text += line[k + 1];
      k += 2;
    } else if (two === "**") {
      toggle("b");
      k += 2;
    } else if (two === "__") {
      toggle("u");
      k += 2;
    } else if (two === "==") {
      toggle("hl");
      k += 2;
    } else if (c === "*") {
      toggle("i");
      k += 1;
    } else {
      text += c;
      k += 1;
    }
  }
  flush();
  return mergeRuns(runs);
}

const BULLET = /^- /;
const NUMBER = /^\d+\. /;

/** A rich note body as blocks: lines, bullet lists and numbered lists (consecutive items group). */
export function parseRich(body: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of body.split("\n")) {
    const kind = BULLET.test(raw) ? "ul" : NUMBER.test(raw) ? "ol" : null;
    if (!kind) {
      blocks.push({ type: "line", runs: parseInline(raw) });
      continue;
    }
    const runs = parseInline(raw.replace(kind === "ul" ? BULLET : NUMBER, ""));
    const last = blocks[blocks.length - 1];
    if (last && last.type === kind) last.items.push(runs);
    else blocks.push({ type: kind, items: [runs] });
  }
  return blocks;
}

/**
 * A plain note (typed before formatting existed): every line as typed, never any styles, so "**" in a
 * password stays "**". Lines typed as a list ("- milk", "1. eggs") show as a real list.
 */
export function plainToBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  for (const line of text.split("\n")) {
    const m = /^(?:([-*•])|(\d+)[.)]) (.*)$/.exec(line);
    const runs = (t: string): Run[] => (t ? [{ text: t, marks: [] }] : []);
    if (!m) {
      blocks.push({ type: "line", runs: runs(line) });
      continue;
    }
    const type = m[1] ? "ul" : "ol";
    const last = blocks[blocks.length - 1];
    if (last && last.type === type) last.items.push(runs(m[3]));
    else blocks.push({ type, items: [runs(m[3])] });
  }
  return blocks;
}

/** The text without any styling, e.g. for a preview or a title suggestion. */
export const blocksToText = (blocks: Block[]) =>
  blocks
    .flatMap((b) => (b.type === "line" ? [b.runs] : b.items))
    .map((runs) => runs.map((r) => r.text).join(""))
    .join("\n");

/* ---------- writing ---------- */

/** Escapes what the parser would read as markup. `_` and `=` only where they could pair up with a marker. */
function escapeText(text: string): string {
  let out = "";
  for (let k = 0; k < text.length; k++) {
    const c = text[k];
    if (c === "\\" || c === "*") out += `\\${c}`;
    else if ((c === "_" || c === "=") && (k === 0 || k === text.length - 1 || text[k - 1] === c || text[k + 1] === c)) out += `\\${c}`;
    else out += c;
  }
  return out;
}

function lineText(runs: Run[]): string {
  let out = "";
  let on: Mark[] = [];
  for (const r of mergeRuns(runs)) {
    for (const m of MARKS) if (on.includes(m) !== r.marks.includes(m)) out += MARKER[m];
    on = r.marks;
    out += escapeText(r.text);
  }
  for (const m of MARKS) if (on.includes(m)) out += MARKER[m];
  return out;
}

/** The editor's lines as a rich note body. Trailing empty lines are dropped. */
export function serializeRich(lines: Line[]): string {
  const out: string[] = [];
  let n = 0;
  for (const line of lines) {
    n = line.kind === "ol" ? n + 1 : 0;
    const text = lineText(line.runs);
    if (line.kind === "ul") out.push(`- ${text}`);
    else if (line.kind === "ol") out.push(`${n}. ${text}`);
    // A paragraph that starts like a list item keeps its text: "\- " and "1\. ".
    else out.push(text.replace(/^-(?= )/, "\\-").replace(/^(\d+)\.(?= )/, "$1\\."));
  }
  while (out.length && out[out.length - 1] === "") out.pop();
  return out.join("\n");
}

/* ---------- the editor's HTML ---------- */

/** The highlight colour in the editor and the note view: see-through amber, readable in light and dark. */
export const HIGHLIGHT = "rgba(234, 179, 8, 0.35)";

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function runsHtml(runs: Run[]): string {
  return runs
    .map((r) => {
      let h = escapeHtml(r.text);
      if (r.marks.includes("u")) h = `<u>${h}</u>`;
      if (r.marks.includes("i")) h = `<i>${h}</i>`;
      if (r.marks.includes("b")) h = `<b>${h}</b>`;
      if (r.marks.includes("hl")) h = `<span style="background-color: ${HIGHLIGHT}">${h}</span>`;
      return h;
    })
    .join("");
}

/** Starting HTML for the editor. All text is escaped, so a note can never inject markup. */
export function blocksToHtml(blocks: Block[]): string {
  return blocks
    .map((b) => {
      if (b.type === "line") return `<div>${runsHtml(b.runs) || "<br>"}</div>`;
      const tag = b.type;
      return `<${tag}>${b.items.map((runs) => `<li>${runsHtml(runs) || "<br>"}</li>`).join("")}</${tag}>`;
    })
    .join("");
}

/* ---------- reading the editor back ---------- */

/** The bits of a DOM node the walker reads (a real Node, or a plain object in tests). */
export interface DomLike {
  nodeType: number;
  nodeName: string;
  nodeValue: string | null;
  childNodes: ArrayLike<DomLike>;
  style?: { fontWeight?: string; fontStyle?: string; textDecorationLine?: string; textDecoration?: string; backgroundColor?: string };
}

const BLOCKS = new Set(["DIV", "P", "H1", "H2", "H3", "H4", "H5", "H6", "BLOCKQUOTE", "PRE", "SECTION", "ARTICLE"]);

function marksOf(el: DomLike): Mark[] {
  const name = el.nodeName.toUpperCase();
  const s = el.style ?? {};
  const out: Mark[] = [];
  const weight = s.fontWeight ?? "";
  if (name === "B" || name === "STRONG" || weight === "bold" || weight === "bolder" || Number(weight) >= 600) out.push("b");
  if (name === "I" || name === "EM" || s.fontStyle === "italic") out.push("i");
  if (name === "U" || /underline/.test(`${s.textDecorationLine ?? ""} ${s.textDecoration ?? ""}`)) out.push("u");
  const bg = (s.backgroundColor ?? "").replace(/\s/g, "");
  if (name === "MARK" || (bg && bg !== "transparent" && bg !== "rgba(0,0,0,0)" && bg !== "initial" && bg !== "inherit")) out.push("hl");
  return out;
}

const CLEAR_BG = new Set(["transparent", "rgba(0,0,0,0)", "initial"]);

/** Styles an inner element turns off again, e.g. "remove highlight" inside a highlighted span. */
function clearedBy(el: DomLike): Mark[] {
  const s = el.style ?? {};
  const out: Mark[] = [];
  if (s.fontWeight === "normal" || s.fontWeight === "400") out.push("b");
  if (s.fontStyle === "normal") out.push("i");
  if (s.textDecorationLine === "none") out.push("u");
  if (CLEAR_BG.has((s.backgroundColor ?? "").replace(/\s/g, ""))) out.push("hl");
  return out;
}

/** The editor's content as lines: paragraphs, bullet items and numbered items, with styled runs. */
export function domToLines(root: DomLike): Line[] {
  const lines: Line[] = [];
  let cur: Line | null = null;
  const start = (kind: Line["kind"]) => {
    cur = { kind, runs: [] };
    lines.push(cur);
    return cur;
  };

  const visit = (node: DomLike, marks: Mark[], list: "ul" | "ol" | null, inItem: boolean) => {
    if (node.nodeType === 3) {
      const parts = (node.nodeValue ?? "").replace(/\u00a0/g, " ").replace(/\u200b/g, "").split("\n");
      parts.forEach((part, k) => {
        if (k > 0) cur = null;
        if (!part) return;
        (cur ?? start(inItem && list ? list : "p")).runs.push({ text: part, marks });
      });
      return;
    }
    if (node.nodeType !== 1) return;
    const name = node.nodeName.toUpperCase();
    if (name === "BR") {
      if (!cur) start(inItem && list ? list : "p");
      cur = null;
      return;
    }
    const kids = Array.from(node.childNodes);
    if (name === "UL" || name === "OL") {
      cur = null;
      for (const k of kids) visit(k, marks, name === "UL" ? "ul" : "ol", false);
      cur = null;
      return;
    }
    if (name === "LI") {
      start(list ?? "ul");
      for (const k of kids) visit(k, marks, list ?? "ul", true);
      cur = null;
      return;
    }
    // Inside a list item, a wrapping <div> or <p> (Safari) does not start a new line.
    const block = BLOCKS.has(name) && !inItem;
    if (block) cur = null;
    const next = [...marks.filter((m) => !clearedBy(node).includes(m)), ...marksOf(node).filter((m) => !marks.includes(m))];
    for (const k of kids) visit(k, next, list, inItem);
    if (block) cur = null;
  };

  for (const k of Array.from(root.childNodes)) visit(k, [], null, false);
  return lines.map((l) => ({ kind: l.kind, runs: mergeRuns(l.runs) }));
}
