"use client";
import { useInfiniteQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queryKeys";
import { activityService } from "../activity.service";
import type { ActivityCursor } from "../activity.types";

const PAGE = 30;

/** The whole feed, one page at a time ("Show more" calls fetchNextPage). */
export const useActivityList = () =>
  useInfiniteQuery({
    queryKey: queryKeys.home.activity.list(),
    queryFn: ({ pageParam }) => activityService.getPage(PAGE, pageParam),
    initialPageParam: null as ActivityCursor | null,
    getNextPageParam: (last) => {
      const end = last[last.length - 1];
      return last.length === PAGE && end
        ? { createdAt: end.createdAt, id: end.id }
        : undefined;
    },
  });
