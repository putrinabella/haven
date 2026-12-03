export type NoteTone = "sage" | "gold" | "rain" | "clay";

export interface Note {
  id: string;
  title: string;
  body: string;
  tone: NoteTone;
  iconSlug: string | null;
  isPinned: boolean;
  updatedAt: string;
}
