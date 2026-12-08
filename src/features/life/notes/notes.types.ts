export type NoteTone = "sage" | "gold" | "rain" | "clay";
/** "plain": shown exactly as typed; "rich": the note editor's markup (see note-format-core). */
export type NoteFormat = "plain" | "rich";

export interface Note {
  id: string;
  title: string;
  body: string;
  tone: NoteTone;
  format: NoteFormat;
  iconSlug: string | null;
  isPinned: boolean;
  updatedAt: string;
}
