import type { CareList } from "../care/care.types";
import type { DayLog } from "../logs/logs.types";
import type { Profile } from "../profile/profile.types";

export type Phase = "menstrual" | "follicular" | "ovulation" | "luteal";
export type GuideKey = Phase | "pms";
export type Chance = "peak" | "high" | "medium" | "low";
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

export interface TodayData {
  profile: Profile;
  forecast: Forecast | null;
  care: CareList | null;
  todayLog?: DayLog | null;
  disclaimer: string;
}
