import type { Forecast } from "../today/today.types";

export interface Period {
  id: string;
  startedOn: string;
  endedOn: string | null;
  note: string | null;
}

export interface PeriodsData {
  stats: NonNullable<Forecast["stats"]>;
  periods: Period[];
}
