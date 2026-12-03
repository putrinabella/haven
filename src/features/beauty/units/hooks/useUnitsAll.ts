"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { unitsService } from "../units.service";
import type { Unit } from "../units.types";

/** Units by status ("opened" for what's in use now). */
export const useUnitsAll = (status: Unit["status"] = "opened") =>
  useBaseAll({
    queryKey: queryKeys.beauty.units.list({ status }),
    fetcher: () => unitsService.getAll({ status }),
  });
