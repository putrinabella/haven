import type { Reminder } from "@/shared/types/session";

/** Response of GET /api/v1/home (see src/app/api/v1/home/route.ts). */
export interface HomeData {
  today: string;
  netWorth: { currency: string; balance: string }[];
  budget: { currency: string; amount: string; spent: string; left: string };
  money: {
    currency: string;
    incomeExpected: string;
    incomeReceived: string;
    householdSpent: string;
    mySpent: string;
  };
  nextAnniversary: {
    id: string;
    title: string;
    since: string;
    on: string;
    daysUntil: number;
    years: number;
  } | null;
  upcomingEvents: {
    id: string;
    title: string;
    date: string;
    category: string;
  }[];
  tasks: {
    id: string;
    title: string;
    dueOn: string | null;
    priority: "high" | "medium" | "low";
    assignedTo: string | null;
  }[];
  beauty: {
    lowCount: number;
    expiringCount: number;
    low: {
      id: string;
      brand: string;
      name: string;
      backupCount: number;
      minStock: number;
    }[];
  };
  cycle: {
    role: "subject" | "partner";
    forecast: {
      today?: {
        cycleDay: number;
        phase: "menstrual" | "follicular" | "ovulation" | "luteal";
        isPeriod: boolean;
        isPms?: boolean;
      };
      nextPeriodOn?: string;
      daysUntilNextPeriod?: number;
      isAlert?: boolean;
    } | null;
  } | null;
  dinner: {
    id: string;
    plannedOn: string;
    slot: string;
    note: string | null;
    recipeId: string | null;
    recipeName: string | null;
  } | null;
  bills: {
    id: string;
    name: string;
    amount: string;
    iconSlug: string | null;
    dueOn: string;
    status: "paid" | "overdue" | "due_today" | "due_soon" | "upcoming";
    daysUntil: number;
  }[];
  reminders: { count: number; urgent: number; top: Reminder[] };
  activity: {
    id: string;
    kind: string;
    title: string;
    iconSlug: string | null;
    actorName: string | null;
    createdAt: string;
  }[];
}
