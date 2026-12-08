export interface DayLog {
  flow: "spotting" | "light" | "medium" | "heavy" | null;
  mood: "happy" | "calm" | "sensitive" | "irritable" | "sad" | "anxious" | null;
  symptoms: string[];
  note: string | null;
}
