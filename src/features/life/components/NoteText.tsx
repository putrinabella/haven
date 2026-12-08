import type { ReactNode } from "react";
import {
  HIGHLIGHT,
  parseRich,
  type Block,
  type Run,
} from "../note-format-core";
import type { Note } from "../notes/notes.types";

function Runs({ runs }: { runs: Run[] }) {
  return runs.map((r, i) => {
    let node: ReactNode = r.text;
    if (r.marks.includes("u")) node = <u>{node}</u>;
    if (r.marks.includes("i")) node = <i>{node}</i>;
    if (r.marks.includes("b")) node = <b>{node}</b>;
    if (r.marks.includes("hl"))
      node = (
        <mark
          className="rounded-[3px] px-0.5 text-inherit"
          style={{ background: HIGHLIGHT }}
        >
          {node}
        </mark>
      );
    return <span key={i}>{node}</span>;
  });
}

function BlockView({ block }: { block: Block }) {
  if (block.type === "line")
    return (
      <p className="min-h-[1lh] whitespace-pre-wrap">
        <Runs runs={block.runs} />
      </p>
    );
  const List = block.type;
  return (
    <List
      className={`my-0.5 pl-5 ${List === "ul" ? "list-disc" : "list-decimal"} marker:text-ink/50`}
    >
      {block.items.map((runs, i) => (
        <li key={i} className="whitespace-pre-wrap pl-0.5">
          <Runs runs={runs} />
        </li>
      ))}
    </List>
  );
}

/** A note's body: formatted notes with their styles and lists, plain notes exactly as typed. */
export function NoteText({
  note,
  className = "",
}: {
  note: Pick<Note, "body" | "format">;
  className?: string;
}) {
  if (note.format !== "rich")
    return (
      <div className={`whitespace-pre-line break-words ${className}`}>
        {note.body}
      </div>
    );
  return (
    <div className={`break-words ${className}`}>
      {parseRich(note.body).map((b, i) => (
        <BlockView key={i} block={b} />
      ))}
    </div>
  );
}
