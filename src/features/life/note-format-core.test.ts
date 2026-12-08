import test from "node:test";
import assert from "node:assert/strict";
import {
  blocksToHtml,
  blocksToText,
  domToLines,
  parseInline,
  parseRich,
  plainToBlocks,
  serializeRich,
  type DomLike,
  type Line,
  type Mark,
  type Run,
} from "./note-format-core.ts";

const r = (text: string, ...marks: Mark[]): Run => ({ text, marks });

test("inline markers", () => {
  assert.deepEqual(parseInline("a **b** *c* __d__ ==e=="), [
    r("a "),
    r("b", "b"),
    r(" "),
    r("c", "i"),
    r(" "),
    r("d", "u"),
    r(" "),
    r("e", "hl"),
  ]);
  // Bold and italic together, then only bold.
  assert.deepEqual(parseInline("***x*** **y**"), [r("x", "b", "i"), r(" "), r("y", "b")]);
  // Escapes are literal.
  assert.deepEqual(parseInline("2\\*3 \\\\ a\\=\\=b"), [r("2*3 \\ a==b")]);
});

test("lists group and paragraphs that look like lists stay paragraphs", () => {
  const blocks = parseRich("Shopping\n- eggs\n- **milk**\n1. first\n2. second\n\n\\- not a bullet\n3\\. not a number");
  assert.deepEqual(blocks, [
    { type: "line", runs: [r("Shopping")] },
    { type: "ul", items: [[r("eggs")], [r("milk", "b")]] },
    { type: "ol", items: [[r("first")], [r("second")]] },
    { type: "line", runs: [] },
    { type: "line", runs: [r("- not a bullet")] },
    { type: "line", runs: [r("3. not a number")] },
  ]);
  assert.equal(blocksToText(blocks), "Shopping\neggs\nmilk\nfirst\nsecond\n\n- not a bullet\n3. not a number");
});

test("serialize writes markers and numbers lists", () => {
  const lines: Line[] = [
    { kind: "p", runs: [r("Hi "), r("there", "b", "hl")] },
    { kind: "ol", runs: [r("one")] },
    { kind: "ol", runs: [r("two", "i")] },
    { kind: "ul", runs: [r("dot")] },
    { kind: "p", runs: [r("- dash 1. x")] },
    { kind: "p", runs: [] },
  ];
  assert.equal(serializeRich(lines), "Hi **==there**==\n1. one\n2. *two*\n- dot\n\\- dash 1. x");
});

/** A repeatable random source. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2 ** 31;
    return s / 2 ** 31;
  };
}

test("any text and styles round-trip exactly", () => {
  const rand = seeded(11);
  const chars = "ab =_*\\-.1 \t#<>&";
  const marks: Mark[] = ["b", "i", "u", "hl"];
  for (let n = 0; n < 3000; n++) {
    const lines: Line[] = [];
    const count = 1 + Math.floor(rand() * 4);
    for (let l = 0; l < count; l++) {
      const runs: Run[] = [];
      for (let k = Math.floor(rand() * 4); k > 0; k--) {
        let text = "";
        for (let c = 1 + Math.floor(rand() * 6); c > 0; c--) text += chars[Math.floor(rand() * chars.length)];
        runs.push({ text, marks: marks.filter(() => rand() < 0.35) });
      }
      const kind = (["p", "p", "ul", "ol"] as const)[Math.floor(rand() * 4)];
      lines.push({ kind, runs });
    }
    const body = serializeRich(lines);
    const back = parseRich(body);
    // Compare as lines of plain text plus styles.
    const want = serializeRich(lines);
    const again = serializeRich(
      back.flatMap((b): Line[] => (b.type === "line" ? [{ kind: "p", runs: b.runs }] : b.items.map((runs) => ({ kind: b.type, runs })))),
    );
    assert.equal(again, want, JSON.stringify(lines));
  }
});

/** A tiny DOM builder for the walker tests. */
const txt = (value: string): DomLike => ({ nodeType: 3, nodeName: "#text", nodeValue: value, childNodes: [] });
const el = (name: string, kids: DomLike[] = [], style?: DomLike["style"]): DomLike => ({
  nodeType: 1,
  nodeName: name,
  nodeValue: null,
  childNodes: kids,
  style,
});

test("editor DOM to lines (Chrome and Safari shapes)", () => {
  const root = el("DIV", [
    txt("first line"),
    el("DIV", [el("B", [txt("bold")]), txt(" and "), el("SPAN", [txt("mark")], { backgroundColor: "rgba(234, 179, 8, 0.35)" })]),
    el("DIV", [el("BR")]),
    el("UL", [el("LI", [txt("a")]), el("LI", [el("DIV", [el("I", [txt("b")])])])]),
    el("OL", [el("LI", [el("U", [txt("c")])])]),
    txt("x"),
    el("BR"),
    txt("y"),
    el("SPAN", [txt("w")], { fontWeight: "700", textDecorationLine: "underline" }),
  ]);
  assert.deepEqual(domToLines(root), [
    { kind: "p", runs: [r("first line")] },
    { kind: "p", runs: [r("bold", "b"), r(" and "), r("mark", "hl")] },
    { kind: "p", runs: [] },
    { kind: "ul", runs: [r("a")] },
    { kind: "ul", runs: [r("b", "i")] },
    { kind: "ol", runs: [r("c", "u")] },
    { kind: "p", runs: [r("x")] },
    { kind: "p", runs: [r("y"), r("w", "b", "u")] },
  ]);
});

test("an inner style can turn an outer one off", () => {
  const hl = { backgroundColor: "rgba(234, 179, 8, 0.35)" };
  const root = el("DIV", [el("DIV", [el("SPAN", [txt("on "), el("SPAN", [txt("off")], { backgroundColor: "transparent" }), el("B", [el("SPAN", [txt("x")], { fontWeight: "normal" })])], hl)])]);
  assert.deepEqual(domToLines(root), [
    { kind: "p", runs: [{ text: "on ", marks: ["hl"] }, { text: "off", marks: [] }, { text: "x", marks: ["hl"] }] },
  ]);
});

test("the editor's zero-width caret spot is dropped", () => {
  assert.deepEqual(domToLines(el("DIV", [el("DIV", [txt("a\u200Bb")])])), [{ kind: "p", runs: [{ text: "ab", marks: [] }] }]);
});

test("plain notes: lines typed as lists become lists, nothing else changes", () => {
  assert.deepEqual(plainToBlocks("Names\n- Mireya: a **wonder**\n- Lunara\n1. one\n2) two\n-not a list"), [
    { type: "line", runs: [{ text: "Names", marks: [] }] },
    { type: "ul", items: [[{ text: "Mireya: a **wonder**", marks: [] }], [{ text: "Lunara", marks: [] }]] },
    { type: "ol", items: [[{ text: "one", marks: [] }], [{ text: "two", marks: [] }]] },
    { type: "line", runs: [{ text: "-not a list", marks: [] }] },
  ]);
});

test("editor HTML escapes text", () => {
  const html = blocksToHtml(parseRich('**<img src=x onerror="alert(1)">**\n- a & b'));
  assert.equal(html, '<div><b>&lt;img src=x onerror=&quot;alert(1)&quot;&gt;</b></div><ul><li>a &amp; b</li></ul>');
});
