"use client";
import {
  CaretLeftIcon,
  CheckIcon,
  HighlighterIcon,
  ListBulletsIcon,
  ListNumbersIcon,
  PushPinIcon,
  TextBIcon,
  TextItalicIcon,
  TextUnderlineIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { dateLocale, t } from "@/shared/i18n";
import { useToast } from "@/shared/layout/Toast";
import { ActionMenu } from "@/shared/ui/ActionMenu";
import { Empty, QueryView } from "@/shared/ui/kit";
import { NOTE_TONES } from "../constants/options";
import {
  blocksToHtml,
  domToLines,
  HIGHLIGHT,
  parseRich,
  plainToBlocks,
  serializeRich,
} from "../note-format-core";
import {
  useNoteAutosave,
  type NoteDraft,
  type SaveStatus,
} from "../notes/hooks/useNoteAutosave";
import { useNotesAll } from "../notes/hooks/useNotesAll";
import { useNotesDelete } from "../notes/hooks/useNotesDelete";
import type { Note, NoteTone } from "../notes/notes.types";

const LIST_HREF = "/life?tab=notes";

/**
 * One note on its own page, always ready to type, saved as you go (like Apple Notes or Keep).
 * `id` "new" starts a note; it is created on the first save and the address then becomes its own.
 */
export function NoteScreen({ id }: { id: string }) {
  const notes = useNotesAll();
  useNotePageChrome();

  if (id === "new")
    return (
      <Page>
        <NoteDoc note={null} />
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
          // Keyed: the page is filled once; later list refreshes must not reset what is being typed.
          return <NoteDoc key={note.id} note={note} />;
        }}
      </QueryView>
    </Page>
  );
}

/** On phones the formatting bar takes the bottom navigation's place while a note is open. */
function useNotePageChrome() {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.notePage = "";
    // Also hidden directly, not only by the globals.css rule, so the bar can never end up under it.
    const nav = document.getElementById("hv-nav");
    nav?.style.setProperty("display", "none", "important");
    return () => {
      delete root.dataset.notePage;
      nav?.style.removeProperty("display");
    };
  }, []);
}

/**
 * The title is text on the note, not a form field. Set inline with priority, so no style pack's field
 * rule (Glass, Brutal) can give it a box or background, whatever stylesheet is loaded.
 */
function bareField(el: HTMLElement | null) {
  if (!el) return;
  for (const [k, v] of [
    ["background", "transparent"],
    ["border", "0"],
    ["border-radius", "0"],
    ["box-shadow", "none"],
    ["outline", "none"],
    ["padding", "0"],
  ])
    el.style.setProperty(k, v, "important");
}

function Page({ children }: { children: ReactNode }) {
  return (
    <div className="fade-in mx-auto w-full max-w-2xl pb-24 md:pb-6">
      {children}
    </div>
  );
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

function shortDate(iso: string | null) {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return "";
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString(dateLocale(), {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

/* ---------- formatting ---------- */

type Tool = "bold" | "italic" | "underline" | "hl" | "ul" | "ol";

const TOOLS: { id: Tool; label: string; keys: string }[] = [
  { id: "bold", label: "Bold", keys: "B" },
  { id: "italic", label: "Italic", keys: "I" },
  { id: "underline", label: "Underline", keys: "U" },
  { id: "hl", label: "Highlight", keys: "Shift+H" },
  { id: "ul", label: "Bullet list", keys: "" },
  { id: "ol", label: "Numbered list", keys: "" },
];

const COMMAND: Record<Exclude<Tool, "hl">, string> = {
  bold: "bold",
  italic: "italic",
  underline: "underline",
  ul: "insertUnorderedList",
  ol: "insertOrderedList",
};

function ToolIcon({ tool }: { tool: Tool }) {
  const cls = "h-5 w-5";
  switch (tool) {
    case "bold":
      return <TextBIcon className={cls} weight="bold" />;
    case "italic":
      return <TextItalicIcon className={cls} weight="bold" />;
    case "underline":
      return <TextUnderlineIcon className={cls} weight="bold" />;
    case "ul":
      return <ListBulletsIcon className={cls} weight="bold" />;
    case "ol":
      return <ListNumbersIcon className={cls} weight="bold" />;
    case "hl":
      // A marker over a yellow stroke, so it reads as "highlight" and not "paint".
      return (
        <span className="relative grid place-items-center">
          <HighlighterIcon className="h-[18px] w-[18px]" weight="bold" />
          <span
            aria-hidden
            className="absolute -bottom-1 h-[3px] w-4 rounded-full"
            style={{ background: "rgb(234 179 8)" }}
          />
        </span>
      );
  }
}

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
  const gap = document.createTextNode("​");
  outer.after(gap);
  if (tail.textContent) gap.after(tail);
  if (!outer.textContent) outer.remove();
  const at = document.createRange();
  at.setStart(gap, 1);
  at.collapse(true);
  sel.removeAllRanges();
  sel.addRange(at);
}

/** The text of the caret's line up to the caret, when the line is a plain paragraph (not a list item). */
function lineBeforeCaret(editor: HTMLElement): Range | null {
  const sel = window.getSelection();
  if (!sel?.isCollapsed || !sel.rangeCount) return null;
  const caret = sel.getRangeAt(0);
  let block: Node | null = caret.startContainer;
  while (
    block &&
    block !== editor &&
    !(block instanceof HTMLElement && /^(DIV|P|LI)$/.test(block.nodeName))
  )
    block = block.parentNode;
  if (!block || block === editor || block.nodeName === "LI") return null;
  const r = document.createRange();
  r.selectNodeContents(block);
  r.setEnd(caret.startContainer, caret.startOffset);
  return r;
}

/** The phone keyboard's height, so the formatting bar can sit right on top of it. */
function useKeyboardInset() {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const on = () =>
      setInset(Math.max(0, window.innerHeight - vv.height - vv.offsetTop));
    vv.addEventListener("resize", on);
    vv.addEventListener("scroll", on);
    on();
    return () => {
      vv.removeEventListener("resize", on);
      vv.removeEventListener("scroll", on);
    };
  }, []);
  return inset;
}

/* ---------- the note ---------- */

function NoteDoc({ note }: { note: Note | null }) {
  const router = useRouter();
  const toast = useToast();
  const remove = useNotesDelete();
  const editorRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const [title, setTitle] = useState(note?.title ?? "");
  const [tone, setTone] = useState<NoteTone>(note?.tone ?? "sage");
  const [pinned, setPinned] = useState(note?.isPinned ?? false);
  const [active, setActive] = useState<ReadonlySet<Tool>>(new Set());
  const [empty, setEmpty] = useState(!note?.body);
  const [focused, setFocused] = useState(false);
  const keyboard = useKeyboardInset();

  // A new note gets its own address once created, without reloading the page (the caret stays put).
  const save = useNoteAutosave(note, (id) =>
    window.history.replaceState(
      null,
      "",
      `/life/notes/${encodeURIComponent(id)}`,
    ),
  );

  // The latest values for building a draft from event handlers.
  const fields = useRef({ title, tone, pinned });
  useEffect(() => {
    fields.current = { title, tone, pinned };
  });

  const draft = useCallback(
    (patch: Partial<NoteDraft> = {}): NoteDraft => {
      const el = editorRef.current;
      const f = fields.current;
      return {
        title: f.title,
        tone: f.tone,
        isPinned: f.pinned,
        body: el ? serializeRich(domToLines(el)).trim() : (note?.body ?? ""),
        ...patch,
      };
    },
    [note],
  );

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
    // A new note starts in the title; an open note is read first, so no keyboard pops up.
    if (!note) titleRef.current?.focus();
    // Only on open: later changes to `note` come from this page's own saves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => bareField(titleRef.current), []);

  // The title grows with its text instead of scrolling sideways.
  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [title]);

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

  const bodyChanged = () => {
    const el = editorRef.current;
    if (!el) return;
    setEmpty(!el.textContent?.replace(/​/g, "") && !el.querySelector("li"));
    save.change(draft());
  };

  const apply = (tool: Tool) => {
    const el = editorRef.current;
    if (!el) return;
    if (document.activeElement !== el) el.focus();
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
    bodyChanged();
    readState();
  };

  const onEditorKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.shiftKey && e.key.toLowerCase() === "h") {
      e.preventDefault();
      apply("hl");
    } else if (mod && ["b", "i", "u"].includes(e.key.toLowerCase())) {
      // The browser applies these itself; only the toolbar needs to catch up.
      requestAnimationFrame(readState);
    }
  };

  // Typing "- " or "1. " at the start of a line starts a list, like other notes apps.
  const onEditorInput = (e: React.FormEvent<HTMLDivElement>) => {
    const ev = e.nativeEvent as InputEvent;
    const el = editorRef.current;
    if (el && ev.inputType === "insertText" && ev.data === " ") {
      const line = lineBeforeCaret(el);
      const text = line?.toString().replace(/ /g, " ") ?? "";
      const list = /^[-*] $/.test(text)
        ? "ul"
        : /^1[.)] $/.test(text)
          ? "ol"
          : null;
      if (line && list) {
        const sel = window.getSelection()!;
        sel.removeAllRanges();
        sel.addRange(line);
        document.execCommand("delete");
        document.execCommand(COMMAND[list]);
        readState();
      }
    }
    bodyChanged();
  };

  const pickTone = (next: NoteTone) => {
    setTone(next);
    save.change(draft({ tone: next }), true);
  };

  const togglePin = () => {
    const next = !pinned;
    setPinned(next);
    save.change(draft({ isPinned: next }), true);
    toast(next ? t("Pinned to the top") : t("Unpinned"));
  };

  const del = async () => {
    const id = await save.stop();
    if (id) {
      try {
        await remove(id)();
      } catch {
        toast(t("Couldn't delete. Try again"));
        return;
      }
    }
    router.push(LIST_HREF);
  };

  const done = () => {
    (document.activeElement as HTMLElement | null)?.blur();
    void save.flush();
  };

  const toolbar = (
    <div
      role="toolbar"
      aria-label={t("Formatting")}
      className="flex items-center gap-0.5"
    >
      {TOOLS.map(({ id, label, keys }, i) => (
        <span key={id} className="flex items-center">
          {i === 4 && (
            <span aria-hidden className="mx-1.5 h-6 w-px bg-ink/15" />
          )}
          <button
            type="button"
            title={keys ? `${t(label)} (Ctrl/⌘+${keys})` : t(label)}
            aria-label={t(label)}
            aria-pressed={active.has(id)}
            // Keeps the text selected: a normal click would move focus to the button.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => apply(id)}
            className={`tap grid h-10 w-10 flex-none place-items-center rounded-xl transition-colors md:h-9 md:w-9 ${
              active.has(id)
                ? "bg-forest text-white"
                : "text-ink/70 hover:bg-ink/5"
            }`}
          >
            <ToolIcon tool={id} />
          </button>
        </span>
      ))}
    </div>
  );

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <BackLink />
        <div className="flex items-center gap-2">
          <TonePicker tone={tone} onPick={pickTone} />
          <button
            type="button"
            aria-pressed={pinned}
            aria-label={pinned ? t("Unpin") : t("Pin to top")}
            title={pinned ? t("Unpin") : t("Pin to top")}
            onClick={togglePin}
            className={`tap grid hit h-9 w-9 place-items-center rounded-full border ${
              pinned
                ? "border-gold-ink/40 bg-butter text-gold-ink"
                : "border-line text-slate"
            }`}
          >
            <PushPinIcon
              className="h-[18px] w-[18px]"
              weight={pinned ? "fill" : "bold"}
            />
          </button>
          <ActionMenu
            placement="down"
            label="More actions"
            actions={[{ label: "Delete note", danger: true, onClick: del }]}
          />
        </div>
      </div>

      <article
        className="mt-3 flex min-h-[calc(100dvh-12rem)] flex-col overflow-hidden rounded-[28px] border border-ink/10 md:min-h-[calc(100dvh-10rem)]"
        style={{ background: NOTE_TONES[tone][1] }}
      >
        <div className="hidden border-b border-ink/10 px-3 py-1.5 md:block">
          {toolbar}
        </div>
        <div
          className="flex flex-1 flex-col px-5 pt-5 pb-8 sm:px-8 sm:pt-6"
          onFocus={() => setFocused(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null))
              setFocused(false);
          }}
        >
          <SaveLine
            status={save.status}
            savedAt={save.savedAt}
            isNew={!note}
            onRetry={() => void save.flush()}
          />
          <textarea
            ref={titleRef}
            rows={1}
            value={title}
            onChange={(e) => {
              const next = e.target.value.replace(/\n/g, " ");
              setTitle(next);
              save.change(draft({ title: next }));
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
            // Inline: the touch-screen 16px field rule in globals.css would otherwise shrink the title.
            style={{ fontSize: "clamp(26px, 3.2vw + 14px, 30px)" }}
            className="hv-bare mt-1.5 w-full resize-none overflow-hidden font-extrabold leading-tight text-ink placeholder:text-ink/30"
          />
          <div className="relative mt-3 flex-1">
            {empty && (
              <span
                aria-hidden
                className="pointer-events-none absolute top-0 left-0 text-base leading-relaxed text-ink/35"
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
              onInput={onEditorInput}
              onKeyDown={onEditorKeyDown}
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
              className="h-full min-h-[30vh] whitespace-pre-wrap break-words text-base leading-relaxed text-ink/85 [&_li]:pl-0.5 [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6"
            />
          </div>
        </div>
      </article>

      {/* Phones: the bar sits on the keyboard (or at the bottom, in the navigation's place). */}
      <div
        className="fixed inset-x-0 z-50 flex items-center justify-between gap-2 border-t border-line bg-surf px-2 pt-1.5 md:hidden"
        style={{
          bottom: keyboard,
          paddingBottom: keyboard
            ? "6px"
            : "calc(env(safe-area-inset-bottom, 0px) + 6px)",
          boxShadow: "0 -10px 24px -14px var(--hv-shadow)",
        }}
      >
        <div className="hs min-w-0 overflow-x-auto">{toolbar}</div>
        {focused && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={done}
            className="tap flex-none rounded-full bg-forest px-4 py-2 text-sm font-bold text-white"
          >
            {t("Done")}
          </button>
        )}
      </div>
    </>
  );
}

function SaveLine({
  status,
  savedAt,
  isNew,
  onRetry,
}: {
  status: SaveStatus;
  savedAt: string | null;
  isNew: boolean;
  onRetry: () => void;
}) {
  if (status === "error")
    return (
      <p role="alert" className="text-xs font-semibold text-terra">
        {t("Not saved yet.")}{" "}
        <button type="button" onClick={onRetry} className="font-bold underline">
          {t("Try again")}
        </button>
      </p>
    );
  const text =
    status === "saving" || status === "waiting"
      ? t("Saving…")
      : status === "saved"
        ? t("Saved")
        : isNew
          ? t("New note")
          : t("Edited {date}", { date: shortDate(savedAt) });
  return (
    <p aria-live="polite" className="text-xs font-semibold text-ink/50">
      {text}
    </p>
  );
}

/** The colour dot in the header: tap for the four note colours. */
function TonePicker({
  tone,
  onPick,
}: {
  tone: NoteTone;
  onPick: (tone: NoteTone) => void;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <span ref={box} className="relative">
      <button
        type="button"
        aria-label={t("Note colour")}
        title={t("Note colour")}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="tap grid hit h-9 w-9 place-items-center rounded-full border border-line"
      >
        <span
          aria-hidden
          className="h-5 w-5 rounded-full border border-ink/30"
          style={{ background: NOTE_TONES[tone][1] }}
        />
      </button>
      {open && (
        <span
          role="menu"
          className="absolute top-11 right-0 z-30 flex min-w-44 flex-col overflow-hidden rounded-2xl border border-line bg-surf py-1 shadow-lg"
        >
          {(Object.keys(NOTE_TONES) as NoteTone[]).map((key) => (
            <button
              key={key}
              type="button"
              role="menuitemradio"
              aria-checked={tone === key}
              onClick={() => {
                setOpen(false);
                onPick(key);
              }}
              className="flex items-center gap-3 px-4 py-2.5 text-left text-sm font-bold text-ink hover:bg-sage/25"
            >
              <span
                aria-hidden
                className="h-5 w-5 flex-none rounded-full border border-ink/15"
                style={{ background: NOTE_TONES[key][1] }}
              />
              <span className="flex-1">{t(NOTE_TONES[key][0])}</span>
              {tone === key && (
                <CheckIcon className="h-4 w-4 text-forest" weight="bold" />
              )}
            </button>
          ))}
        </span>
      )}
    </span>
  );
}
