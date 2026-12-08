export type EventCategory =
  | "money"
  | "bills"
  | "date"
  | "health"
  | "home"
  | "family"
  | "anniversary"
  | "other";

export interface LifeEvent {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string | null;
  isAllDay: boolean;
  category: EventCategory;
  repeatsYearly: boolean;
  location: string | null;
  note: string | null;
}
