export interface Profile {
  id: string;
  subjectUserId: string;
  role: "subject" | "partner";
  cycleLength: number;
  periodLength: number;
  lutealLength: number;
  headsUpDays: number;
  goal: "conceive" | "avoid" | "track";
  partnerAccess: "guide_only" | "full";
  headsUpSentFor: string | null;
}

/** The numbers the settings sheet edits (PUT /cycle/profile). */
export type ProfileInput = Partial<
  Omit<Profile, "id" | "subjectUserId" | "role" | "headsUpSentFor">
>;
