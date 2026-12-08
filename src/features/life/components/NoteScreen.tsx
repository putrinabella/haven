"use client";
import {
  CaretLeftIcon,
  CheckIcon,
  HighlighterIcon,
  ListBulletsIcon,
  ListNumbersIcon,
  PencilSimpleIcon,
  PushPinIcon,
  PushPinSlashIcon,
  TextBIcon,
  TextItalicIcon,
  TextUnderlineIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ElementType,
} from "react";
import ActionButton from "@/shared/components/ActionButton";
import { t, dateLocale } from "@/shared/i18n";
import { useToast } from "@/shared/layout/Toast";
import { Empty, QueryView } from "@/shared/ui/kit";
import { confirmAlert } from "@/shared/utils/showAlert";
import { NOTE_TONES } from "../constants/options";
import {
  blocksToHtml,
  blocksToText,
  domToLines,
  HIGHLIGHT,
  parseRich,
  plainToBlocks,
  serializeRich,
} from "../note-format-core";
import { useNotesAll } from "../notes/hooks/useNotesAll";
import { useNotesDelete } from "../notes/hooks/useNotesDelete";
import { useNotesForm } from "../notes/hooks/useNotesForm";
import type { Note, NoteTone } from "../notes/notes.types";
import { NoteText } from "./NoteText";

const LIST_HREF = "/life?tab=notes";

/** One note on its own page: read it, or write it with basic formatting. `id` "new" starts a note. */
export function NoteScreen({ id }: { id: string }) {
  const router = useRouter();
  const notes = useNotesAll();
  const [editing, setEditing] = useState(false);

  if (id === "new")
    return (
      <Page>
        <NoteEditor
          note={null}
          onCancel={() => router.push(LIST_HREF)}
          onSaved={(saved) =>
            router.replace(`/life/notes/${encodeURIComponent(saved.id)}`)
          }
        />
      </Page>
    );

  return (
    <Page>
      <QueryView query={notes} rows={4}>
        {(rows) => {
          const note = rows.find((n) => n.id === id);
          if (!note)
            return (
              <>
                <BackLink />
                <Empty>{t("This note isn't here anymore.")}</Empty>
              </>
            );
          return editing ? (
            <NoteEditor
              note={note}
              onCancel={() => setEditing(false)}
              onSaved={() => setEditing(false)}
            />
          ) : (
            <NoteView note={note} onEdit={() => setEditing(true)} />
          );
        }}
      </QueryView>
    </Page>
  );
}

function Page({ children }: { children: React.ReactNode }) {
  return <div className="fade-in mx-auto w-full max-w-2xl">{children}</div>;
}

function BackLink() {
  return (
    <Link
      href={LIST_HREF}
      className="tap -ml-1 inline-flex items-center gap-1 py-1 text-sm font-bold text-forest"
    >
      <CaretLeftIcon className="h-4 w-4" weight="bold" />
      {t("Notes")}
    </Link>
  );
}

function editedOn(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString(dateLocale(), {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

/* ---------- reading ---------- */

function NoteView({ note, onEdit }: { note: Note; onEdit: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const form = useNotesForm();
  const remove = useNotesDelete();
  const [busy, setBusy] = useState<"pin" | "delete" | null>(null);

  const togglePin = async () => {
    setBusy("pin");
    try {
      await form.update(note.id)({ isPinned: !note.isPinned });
    } catch {
      toast(t("Couldn't save. Try again"));
    } finally {
      setBusy(null);
    }
  };

  const del = async () => {
    const fn = remove(note.id);
    if (
      !fn.undoable &&
      !(await confirmAlert({
        title: t("Delete this note?"),
        confirmButtonText: "Delete",
        confirmButtonColor: "error",
      }))
    )
      return;
    setBusy("delete");
    try {
      await fn();
      router.push(LIST_HREF);
    } catch {
      toast(t("Couldn't delete. Try again"));
      setBusy(null);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <BackLink />
        <div className="flex items-center gap-1.5">
          <ActionButton
            variant="ghost"
            size="sm"
            icon={note.isPinned ? PushPinSlashIcon : PushPinIcon}
            tooltip={note.isPinned ? t("Unpin") : t("Pin to top")}
            aria-pressed={note.isPinned}
            loading={busy === "pin"}
            onClick={togglePin}
          />
          <ActionButton
            variant="ghost"
            size="sm"
            icon={TrashIcon}
            tooltip={t("Delete")}
            loading={busy === "delete"}
            onClick={del}
          />
          <ActionButton
            variant="primary"
            size="sm"
            icon={PencilSimpleIcon}
            label={t("Edit")}
            onClick={onEdit}
          />
        </div>
      </div>
      <article
        className="mt-3 min-h-[50vh] rounded-[28px] border border-line/60 px-5 py-6 sm:px-8 sm:py-8"
        style={{ background: NOTE_TONES[note.tone][1] }}
      >
        <p className="flex items-center gap-1.5 text-xs font-semibold text-ink/55">
          {note.isPinned && (
            <PushPinIcon className="h-3.5 w-3.5 text-gold-ink" weight="fill" />
          )}
          {t("Edited {date}", { date: editedOn(note.updatedAt) })}
        </p>
        <h1 className="mt-2 text-2xl font-extrabold leading-tight break-words sm:text-[28px]">
          {note.title}
        </h1>
        <NoteText
          note={note}
          className="mt-4 text-[15px] leading-relaxed text-ink/85"
        />
      </article>
    </>
  );
}

/* ---------- writing ---------- */

type Tool = "bold" | "italic" | "underline" | "hl" | "ul" | "ol";

const TOOLS: { id: Tool; label: string; Icon: ElementType }[] = [
  { id: "bold", label: "Bold", Icon: TextBIcon },
  { id: "italic", label: "Italic", Icon: TextItalicIcon },
  { id: "underline", label: "Underline", Icon: TextUnderlineIcon },
  { id: "hl", label: "Highlight", Icon: HighlighterIcon },
  { id: "ul", label: "Bullet list", Icon: ListBulletsIcon },
  { id: "ol", label: "Numbered list", Icon: ListNumbersIcon },
];

const COMMAND: Record<Exclude<Tool, "hl">, string> = {
  bold: "bold",
  italic: "italic",
  underline: "underline",
  ul: "insertUnorderedList",
  ol: "insertOrderedList",
};

const CLEAR_BG = new Set(["", "transparent", "rgba(0, 0, 0, 0)", "initial"]);

const isHighlight = (node: Node): node is HTMLElement =>
  node instanceof HTMLElement &&
  (node.nodeName === "MARK" || !CLEAR_BG.has(node.style.backgroundColor));

/** Whether the caret sits in highlighted text (the nearest element with a background decides). */
function inHighlight(editor: HTMLElement): boolean {
  let node: Node | null = window.getSelection()?.anchorNode ?? null;
  while (node && node !== editor) {
    if (node instanceof HTMLElement) {
      if (node.nodeName === "MARK") return true;
      if (node.style.backgroundColor) return isHighlight(node);
    }
    node = node.parentNode;
  }
  return false;
}

/**
 * Turning highlight off with only a caret: browsers keep typing inside the highlighted span, so the
 * span is split at the caret and the caret is put between the halves (in a zero-width space, which
 * reading the note back drops).
 */
function leaveHighlight(editor: HTMLElement) {
  const sel = window.getSelection();
  if (!sel?.rangeCount) return;
  const caret = sel.getRangeAt(0);
  let outer: HTMLElement | null = null;
  for (
    let n: Node | null = caret.startContainer;
    n && n !== editor;
    n = n.parentNode
  )
    if (isHighlight(n)) outer = n;
  if (!outer) return;
  const rest = document.createRange();
  rest.setStart(caret.startContainer, caret.startOffset);
  rest.setEndAfter(outer);
  const tail = rest.extractContents();
  const gap = document.createTextNode("\u200B");
  outer.after(gap);
  if (tail.textContent) gap.after(tail);
  if (!outer.textContent) outer.remove();
  const at = document.createRange();
  at.setStart(gap, 1);
  at.collapse(true);
  sel.removeAllRanges();
  sel.addRange(at);
}

function NoteEditor({
  note,
  onCancel,
  onSaved,
}: {
  note: Note | null;
  onCancel: () => void;
  onSaved: (note: Note) => void;
}) {
  const toast = useToast();
  const form = useNotesForm();
  const editorRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState(note?.title ?? "");
  const [tone, setTone] = useState<NoteTone>(note?.tone ?? "sage");
  const [active, setActive] = useState<ReadonlySet<Tool>>(new Set());
  const [empty, setEmpty] = useState(!note?.body);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  // The editor is filled once, by hand: React must not re-render what the person is typing.
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const blocks = !note
      ? []
      : note.format === "rich"
        ? parseRich(note.body)
        : plainToBlocks(note.body);
    el.innerHTML = blocksToHtml(
      blocks.length ? blocks : [{ type: "line", runs: [] }],
    );
    try {
      document.execCommand("defaultParagraphSeparator", false, "div");
    } catch {}
    if (note) el.focus();
    else titleRef.current?.focus();
    // Only on open: later changes to `note` come from this editor's own save.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const readState = useCallback(() => {
    const el = editorRef.current;
    const sel = window.getSelection();
    if (!el || !sel?.anchorNode || !el.contains(sel.anchorNode)) return;
    const on = new Set<Tool>();
    for (const tool of TOOLS) {
      const yes =
        tool.id === "hl"
          ? inHighlight(el)
          : document.queryCommandState(COMMAND[tool.id]);
      if (yes) on.add(tool.id);
    }
    setActive(on);
  }, []);

  useEffect(() => {
    document.addEventListener("selectionchange", readState);
    return () => document.removeEventListener("selectionchange", readState);
  }, [readState]);

  const changed = () => {
    const el = editorRef.current;
    if (!el) return;
    setDirty(true);
    setEmpty(
      !el.textContent?.replace(/\u200B/g, "") && !el.querySelector("li"),
    );
  };

  const apply = (tool: Tool) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const caretOnly = window.getSelection()?.isCollapsed ?? true;
    if (tool === "hl" && caretOnly && inHighlight(el)) {
      leaveHighlight(el);
    } else if (tool === "hl") {
      const on = inHighlight(el);
      document.execCommand("styleWithCSS", false, "true");
      document.execCommand(
        "hiliteColor",
        false,
        on ? "transparent" : HIGHLIGHT,
      );
      document.execCommand("styleWithCSS", false, "false");
    } else {
      document.execCommand("styleWithCSS", false, "false");
      document.execCommand(COMMAND[tool]);
    }
    changed();
    readState();
  };

  const cancel = async () => {
    if (
      dirty &&
      !(await confirmAlert({
        title: t("Discard your changes?"),
        confirmButtonText: "Discard",
        confirmButtonColor: "error",
      }))
    )
      return;
    onCancel();
  };

  const save = async () => {
    const el = editorRef.current;
    if (!el) return;
    const body = serializeRich(domToLines(el)).trim();
    if (!body) {
      toast(t("Write something in the note first"));
      el.focus();
      return;
    }
    const firstLine =
      blocksToText(parseRich(body))
        .split("\n")
        .find((l) => l.trim())
        ?.trim() ?? "";
    const name = title.trim() || firstLine.slice(0, 60) || t("Untitled");
    setSaving(true);
    try {
      const payload = { title: name, body, tone, format: "rich" as const };
      const saved = (await form.save(note?.id, payload)) as Note;
      setDirty(false);
      onSaved(saved);
    } catch {
      // The text stays in the editor, so nothing is lost.
      toast(t("Couldn't save. Try again"));
    } finally {
      setSaving(false);
    }
  };

  // Ctrl/Cmd+S saves, like other note apps.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      void save();
    }
  };

  return (
    <div onKeyDown={onKeyDown}>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => void cancel()}
          className="tap -ml-1 inline-flex items-center gap-1 py-1 text-sm font-bold text-forest"
        >
          <CaretLeftIcon className="h-4 w-4" weight="bold" />
          {t("Cancel")}
        </button>
        <ActionButton
          size="sm"
          icon={CheckIcon}
          label={t("Save")}
          loading={saving}
          onClick={save}
        />
      </div>

      {/* Stays in reach while a long note scrolls. */}
      <div
        role="toolbar"
        aria-label={t("Formatting")}
        className="sticky top-2 z-10 mt-3 flex items-center gap-1 overflow-x-auto rounded-2xl border border-line/60 bg-surf/95 p-1.5 shadow-sm backdrop-blur"
      >
        {TOOLS.map(({ id, label, Icon }, i) => (
          <span key={id} className="flex items-center">
            {i === 4 && <span aria-hidden className="mx-1 h-6 w-px bg-line" />}
            <button
              type="button"
              title={t(label)}
              aria-label={t(label)}
              aria-pressed={active.has(id)}
              // Keeps the text selected: a normal click would move focus to the button.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => apply(id)}
              className={`tap grid h-10 w-10 flex-none place-items-center rounded-xl transition-colors ${
                active.has(id)
                  ? "bg-forest text-white"
                  : "text-ink/75 hover:bg-sage/40"
              }`}
            >
              <Icon className="h-5 w-5" weight="bold" />
            </button>
          </span>
        ))}
      </div>

      <div
        className="mt-3 rounded-[28px] border border-line/60 px-5 py-6 sm:px-8 sm:py-8"
        style={{ background: NOTE_TONES[tone][1] }}
      >
        <input
          ref={titleRef}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setDirty(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              editorRef.current?.focus();
            }
          }}
          maxLength={160}
          placeholder={t("Title")}
          aria-label={t("Title")}
          className="w-full bg-transparent text-2xl font-extrabold leading-tight outline-none placeholder:text-ink/35 sm:text-[28px]"
        />
        <div className="relative mt-4">
          {empty && (
            <span
              aria-hidden
              className="pointer-events-none absolute left-0 top-0 text-[15px] leading-relaxed text-ink/40"
            >
              {t("Start writing…")}
            </span>
          )}
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            role="textbox"
            aria-multiline
            aria-label={t("Note")}
            onInput={changed}
            onPaste={(e) => {
              // Only the words come in: styles from other apps would not fit the note.
              e.preventDefault();
              document.execCommand(
                "insertText",
                false,
                e.clipboardData.getData("text/plain"),
              );
            }}
            // The note paper already shows where you type, so no focus box around the text.
            style={{ outline: "none" }}
            className="min-h-[40vh] whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink/85 outline-none [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:pl-0.5"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-ink/60">{t("Colour")}</span>
        {(Object.keys(NOTE_TONES) as NoteTone[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={tone === key}
            onClick={() => {
              setTone(key);
              setDirty(true);
            }}
            className={`tap inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-bold ${
              tone === key
                ? "border-forest text-forest"
                : "border-line/70 text-ink/70"
            }`}
          >
            <span
              aria-hidden
              className="h-4 w-4 rounded-full border border-ink/10"
              style={{ background: NOTE_TONES[key][1] }}
            />
            {t(NOTE_TONES[key][0])}
          </button>
        ))}
      </div>
    </div>
  );
}
