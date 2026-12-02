import {
  CalendarBlankIcon,
  CheckCircleIcon,
  CookingPotIcon,
  DropIcon,
  HeartIcon,
  ReceiptIcon,
  SparkleIcon,
  TelevisionIcon,
  WalletIcon,
  type Icon,
} from "@phosphor-icons/react";

/** Where a reminder leads and which icon it shows, by its `kind`. */
export const REMINDER_META: Record<string, { href: string; Icon: Icon }> = {
  period_heads_up: { href: "/cycle?tab=guide", Icon: DropIcon },
  pms: { href: "/cycle?tab=guide", Icon: HeartIcon },
  fertile_window: { href: "/cycle", Icon: HeartIcon },
  beauty_expiry: { href: "/beauty", Icon: SparkleIcon },
  events: { href: "/life?tab=events", Icon: CalendarBlankIcon },
  bills: { href: "/finance?tab=bills", Icon: ReceiptIcon },
  income: { href: "/finance?tab=money", Icon: WalletIcon },
  pantry: { href: "/food?tab=pantry", Icon: CookingPotIcon },
  assets: { href: "/assets", Icon: TelevisionIcon },
  chores: { href: "/finance?tab=chores", Icon: CheckCircleIcon },
};

export const reminderMeta = (kind: string) =>
  REMINDER_META[kind] ?? { href: "/", Icon: CalendarBlankIcon };
