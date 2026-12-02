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
    name: "Menstruasi",
    icon: "drop",
    color: "var(--color-terra)",
    bg: "var(--color-blush)",
    tag: "Istirahat dan pulih",
    feel: "Energi turun dan kram itu normal. Tubuh butuh hangat dan tenang.",
    skin: "Kulit kering dan sensitif. Pakai pelembap, hindari eksfoliasi.",
    self: "Kompres hangat, makanan kaya zat besi, tidur cukup.",
  },
  follicular: {
    name: "Folikular",
    icon: "plant",
    color: "var(--color-forest)",
    bg: "var(--color-mint)",
    tag: "Energi naik",
    feel: "Mood naik, fokus tajam, kulit mulai cerah.",
    skin: "Kulit paling stabil. Waktu bagus mencoba produk baru.",
    self: "Waktu pas untuk olahraga dan rencana baru.",
  },
  ovulation: {
    name: "Ovulasi",
    icon: "sun",
    color: "var(--color-gold)",
    bg: "var(--color-butter)",
    tag: "Puncak energi",
    feel: "Percaya diri dan sosial. Energi di puncaknya.",
    skin: "Minyak sedikit naik. Cleansing ringan dan sunscreen.",
    self: "Waktu pas untuk kencan dan ngobrol hal penting.",
  },
  luteal: {
    name: "Luteal",
    icon: "moon",
    color: "#5B6F8A",
    bg: "color-mix(in srgb, #5B6F8A 16%, var(--color-surf))",
    tag: "Melambat",
    feel: "Energi pelan-pelan turun, gampang lapar dan lelah.",
    skin: "Rawan jerawat. Jaga kulit tetap bersih, kurangi gula.",
    self: "Kurangi jadwal, banyak minum air, tidur lebih awal.",
  },
};

export const GUIDE: Record<
  GuideKey,
  { title: string; do: string[]; dont: string[] }
> = {
  menstrual: {
    title: "Dia sedang haid",
    do: [
      "Siapkan kompres hangat dan teh jahe",
      "Ambil alih tugas rumah tanpa diminta",
      "Tawarkan makanan favoritnya",
      "Biarkan dia istirahat lebih lama",
    ],
    dont: [
      "Jangan bilang “lebay”",
      "Jangan ajak aktivitas berat",
      "Jangan tunda kalau dia butuh sesuatu",
    ],
  },
  pms: {
    title: "Mode lembut: PMS / menjelang haid",
    do: [
      "Stok camilan dan cokelat favoritnya",
      "Ambil alih chores tanpa diminta",
      "Dengarkan dulu, jangan langsung kasih solusi",
      "Kirim pesan manis di siang hari",
    ],
    dont: [
      "Jangan bahas topik berat dulu",
      "Jangan tanya “lagi PMS ya?”",
      "Jangan ambil hati kalau dia sensitif",
    ],
  },
  follicular: {
    title: "Energinya sedang naik",
    do: [
      "Ajak olahraga bareng",
      "Rencanakan hal baru berdua",
      "Dukung proyek atau idenya",
    ],
    dont: ["Jangan sia-siakan semangatnya dengan rebahan seharian"],
  },
  ovulation: {
    title: "Sedang di puncak energi",
    do: [
      "Ajak kencan atau makan di luar",
      "Puji dia",
      "Waktu bagus untuk obrolan penting",
    ],
    dont: ["Jangan lupa ekspresikan sayang"],
  },
  luteal: {
    title: "Energinya mulai turun",
    do: [
      "Bantu lebih banyak di rumah",
      "Siapkan makanan sehat",
      "Beri ruang kalau dia butuh tenang",
    ],
    dont: ["Jangan menumpuk agenda di akhir pekan"],
  },
};

export const CARE_LABEL: Record<CareItem, [label: string, icon: string]> = {
  comfort_snacks: ["Beli camilan favorit dan cokelat", "cookie"],
  warm_compress: ["Siapkan kompres hangat dan teh jahe", "thermometer"],
  pads_stock: ["Cek stok pembalut", "package"],
  take_over_chores: ["Ambil alih tugas rumah", "broom"],
  free_weekend: ["Kosongkan jadwal akhir pekan", "calendar-blank"],
  sweet_message: ["Kirim pesan manis", "chat-circle-dots"],
};

export const FLOWS: [NonNullable<DayLog["flow"]>, string][] = [
  ["spotting", "Flek"],
  ["light", "Ringan"],
  ["medium", "Sedang"],
  ["heavy", "Banyak"],
];
export const MOODS: [NonNullable<DayLog["mood"]>, string][] = [
  ["happy", "😊 Senang"],
  ["calm", "😌 Tenang"],
  ["sensitive", "🥺 Sensitif"],
  ["irritable", "😤 Mudah kesal"],
  ["sad", "😢 Sedih"],
  ["anxious", "😟 Cemas"],
];
export const SYMPTOMS: [string, string][] = [
  ["cramps", "Kram"],
  ["bloating", "Kembung"],
  ["headache", "Sakit kepala"],
  ["acne", "Jerawat"],
  ["back_pain", "Sakit punggung"],
  ["tender_breasts", "Payudara nyeri"],
  ["fatigue", "Lelah"],
  ["cravings", "Ngidam"],
  ["nausea", "Mual"],
  ["insomnia", "Susah tidur"],
];
export const CHANCE: Record<Chance, [label: string, cls: string]> = {
  peak: ["Puncak", "bg-forest text-white"],
  high: ["Tinggi", "bg-sage text-forest"],
  medium: ["Sedang", "bg-butter text-gold-ink"],
  low: ["Rendah", "bg-line text-slate"],
};
