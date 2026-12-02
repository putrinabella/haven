"use client";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useToday } from "@/shared/hooks/use-today";
import type { Reminder } from "@/shared/hooks/use-session";
import { api } from "@/shared/service/api";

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

export type ActivityEntry = HomeData["activity"][number];

const PAGE = 30;
/** GET /api/v1/activity, newest first, paged by the last entry's createdAt. */
export const useActivity = () =>
  useInfiniteQuery({
    queryKey: ["activity"],
    queryFn: ({ pageParam }) =>
      api.get<ActivityEntry[]>("/activity", {
        limit: PAGE,
        ...(pageParam
          ? { before: pageParam.createdAt, beforeId: pageParam.id }
          : {}),
      }),
    initialPageParam: null as { createdAt: string; id: string } | null,
    getNextPageParam: (last) => {
      const end = last[last.length - 1];
      return last.length === PAGE && end
        ? { createdAt: end.createdAt, id: end.id }
        : undefined;
    },
  });

export const homeKeys = {
  all: ["home"] as const,
  day: (today: string) => ["home", today] as const,
};

export function useHome() {
  const { today, tz } = useToday();
  return useQuery({
    queryKey: homeKeys.day(today),
    queryFn: () => api.get<HomeData>("/home", { today, tz }),
  });
}

/** Ticks a task off from the Home snapshot (optimistic: it disappears at once). */
export function useCompleteTask() {
  const qc = useQueryClient();
  const { today } = useToday();
  return useMutation({
    mutationFn: (id: string) =>
      api.send("PATCH", `/life/tasks/${id}`, {
        completedAt: new Date().toISOString(),
      }),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: homeKeys.day(today) });
      const prev = qc.getQueryData<HomeData>(homeKeys.day(today));
      if (prev)
        qc.setQueryData<HomeData>(homeKeys.day(today), {
          ...prev,
          tasks: prev.tasks.filter((task) => task.id !== id),
        });
      return { prev };
    },
    onError: (_e, _id, ctx) =>
      ctx?.prev && qc.setQueryData(homeKeys.day(today), ctx.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: homeKeys.all }),
  });
}
