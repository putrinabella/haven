"use client";
import { useApi, useCrud } from "@/shared/hooks/use-resource";
import { useToday } from "@/shared/hooks/use-today";

/* Client types, hooks and copy for /api/v1/cycle/* (shapes from src/features/cycle). */

export type Phase = "menstrual" | "follicular" | "ovulation" | "luteal";
export type GuideKey = Phase | "pms";
export type Chance = "peak" | "high" | "medium" | "low";
export const CARE_ITEMS = [
  "comfort_snacks",
  "warm_compress",
  "pads_stock",
  "take_over_chores",
  "free_weekend",
  "sweet_message",
] as const;
export type CareItem = (typeof CARE_ITEMS)[number];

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
export interface Day {
  date: string;
  cycleDay: number;
  cycleLength: number;
  phase: Phase;
  isPeriod: boolean;
  isPms: boolean;
  isProjected: boolean;
  /** Full access only. */
  isFertile?: boolean;
  isOvulation?: boolean;
  chance?: Chance;
}
export interface Forecast {
  today: Day;
  nextPeriodOn: string;
  daysUntilNextPeriod: number;
  isHeadsUp: boolean;
  isAlert: boolean;
  guideKey: GuideKey;
  careCycleKey: string;
  /** Full access only. */
  nextOvulationOn?: string;
  fertileWindow?: { from: string; to: string };
  pmsStartsOn?: string;
  stats?: {
    averageLength: number;
    periodLength: number;
    variability: number;
    isRegular: boolean;
    recentLengths: number[];
  };
}
export interface DayLog {
  flow: "spotting" | "light" | "medium" | "heavy" | null;
  mood: "happy" | "calm" | "sensitive" | "irritable" | "sad" | "anxious" | null;
  symptoms: string[];
  note: string | null;
}
export interface TodayData {
  profile: Profile;
  forecast: Forecast | null;
  care: {
    cycleKey: string;
    items: { item: CareItem; checked: boolean; checkedBy: string | null }[];
  } | null;
  todayLog?: DayLog | null;
  disclaimer: string;
}
export interface Period {
  id: string;
  startedOn: string;
  endedOn: string | null;
  note: string | null;
}
export interface Intimacy {
  id: string;
  occurredOn: string;
  protection: "not_recorded" | "protected" | "unprotected";
  note: string | null;
}

const C = "cycle";
export const useProfile = () =>
  useApi<Profile | null>([C, "profile"], "/cycle/profile");
export function useCycleToday(enabled: boolean) {
  const { today } = useToday();
  return useApi<TodayData>(
    [C, "today"],
    "/cycle/today",
    { today },
    { enabled },
  );
}
export const usePeriods = (enabled: boolean) =>
  useApi<{ stats: NonNullable<Forecast["stats"]>; periods: Period[] }>(
    [C, "periods"],
    "/cycle/periods",
    undefined,
    {
      enabled,
    },
  );
export function useIntimacy(enabled: boolean) {
  const { today } = useToday();
  const from = new Date(`${today}T00:00:00`);
  from.setDate(from.getDate() - 90);
  return useApi<Intimacy[]>(
    [C, "intimacy"],
    "/cycle/intimacy",
    { from: from.toLocaleDateString("en-CA"), to: today },
    {
      enabled,
    },
  );
}
export const useCycleCrud = (path: string) => useCrud(path, [C, "calendar"]);

/* ---- copy (Indonesian, like the prototype) ---- */

export const PHASES: Record<
  Phase,
  {
    name: string;
    icon: string;
    color: string;
    bg: string;
    tag: string;
    feel: string;
    skin: string;
    self: string;
  }
> = {
  menstrual: {
    name: "Menstrual",
    icon: "drop",
    color: "var(--color-terra)",
    bg: "var(--color-blush)",
    tag: "Rest and recover",
    feel: "Low energy and cramps are normal. The body needs warmth and calm.",
    skin: "Skin is dry and sensitive. Moisturise, skip exfoliating.",
    self: "Warm compress, iron-rich food, enough sleep.",
  },
  follicular: {
    name: "Follicular",
    icon: "plant",
    color: "var(--color-forest)",
    bg: "var(--color-mint)",
    tag: "Energy rising",
    feel: "Mood lifts, focus sharpens, skin starts to glow.",
    skin: "Skin is at its most stable. A good time to try new products.",
    self: "A good time for exercise and new plans.",
  },
  ovulation: {
    name: "Ovulation",
    icon: "sun",
    color: "var(--color-gold)",
    bg: "var(--color-butter)",
    tag: "Peak energy",
    feel: "Confident and social. Energy at its peak.",
    skin: "A little oilier. Gentle cleansing and sunscreen.",
    self: "A good time for a date and important talks.",
  },
  luteal: {
    name: "Luteal",
    icon: "moon",
    color: "#5B6F8A",
    bg: "color-mix(in srgb, #5B6F8A 16%, var(--color-surf))",
    tag: "Slowing down",
    feel: "Energy slowly drops; hungry and tired more easily.",
    skin: "Prone to breakouts. Keep skin clean, cut down on sugar.",
    self: "Lighter schedule, plenty of water, early nights.",
  },
};

export const GUIDE: Record<
  GuideKey,
  { title: string; do: string[]; dont: string[] }
> = {
  menstrual: {
    title: "She's on her period",
    do: [
      "Prepare a warm compress and ginger tea",
      "Take over chores without being asked",
      "Offer her favourite food",
      "Let her rest longer",
    ],
    dont: [
      "Don't call it “overreacting”",
      "Don't suggest anything strenuous",
      "Don't put it off when she needs something",
    ],
  },
  pms: {
    title: "Gentle mode: PMS / period coming",
    do: [
      "Stock up on her favourite snacks and chocolate",
      "Take over chores without being asked",
      "Listen first, don't jump to solutions",
      "Send a sweet message during the day",
    ],
    dont: [
      "Hold off on heavy topics",
      "Don't ask “is it PMS?”",
      "Don't take it personally if she's sensitive",
    ],
  },
  follicular: {
    title: "Her energy is rising",
    do: [
      "Exercise together",
      "Plan something new together",
      "Support her projects and ideas",
    ],
    dont: ["Don't waste her drive lazing around all day"],
  },
  ovulation: {
    title: "At peak energy",
    do: [
      "Take her on a date or out to eat",
      "Compliment her",
      "A good time for important talks",
    ],
    dont: ["Don't forget to show affection"],
  },
  luteal: {
    title: "Her energy is starting to drop",
    do: [
      "Help more around the house",
      "Make healthy food",
      "Give her space when she needs quiet",
    ],
    dont: ["Don't pack the weekend with plans"],
  },
};

export const CARE_LABEL: Record<CareItem, [label: string, icon: string]> = {
  comfort_snacks: ["Buy her favourite snacks and chocolate", "cookie"],
  warm_compress: ["Prepare a warm compress and ginger tea", "thermometer"],
  pads_stock: ["Check the pad supply", "package"],
  take_over_chores: ["Take over the chores", "broom"],
  free_weekend: ["Keep the weekend free", "calendar-blank"],
  sweet_message: ["Send a sweet message", "chat-circle-dots"],
};

export const FLOWS: [NonNullable<DayLog["flow"]>, string][] = [
  ["spotting", "Spotting"],
  ["light", "Light flow"],
  ["medium", "Medium"],
  ["heavy", "Heavy flow"],
];
export const MOODS: [NonNullable<DayLog["mood"]>, string][] = [
  ["happy", "😊 Happy"],
  ["calm", "😌 Calm"],
  ["sensitive", "🥺 Sensitive"],
  ["irritable", "😤 Irritable"],
  ["sad", "😢 Sad"],
  ["anxious", "😟 Anxious"],
];
export const SYMPTOMS: [string, string][] = [
  ["cramps", "Cramps"],
  ["bloating", "Bloating"],
  ["headache", "Headache"],
  ["acne", "Acne"],
  ["back_pain", "Back pain"],
  ["tender_breasts", "Tender breasts"],
  ["fatigue", "Tired"],
  ["cravings", "Cravings"],
  ["nausea", "Nausea"],
  ["insomnia", "Trouble sleeping"],
];
export const CHANCE: Record<Chance, [label: string, cls: string]> = {
  peak: ["Peak", "bg-forest text-white"],
  high: ["High", "bg-sage text-forest"],
  medium: ["Medium", "bg-butter text-gold-ink"],
  low: ["Low", "bg-line text-slate"],
};
