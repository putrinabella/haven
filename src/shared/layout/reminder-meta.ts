import { t } from "@/shared/i18n";
import {
  CalendarBlankIcon,
  ChartPieIcon,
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
  chores: { href: "/life?tab=chores", Icon: CheckCircleIcon },
  budget: { href: "/finance", Icon: ChartPieIcon },
};

export const reminderMeta = (kind: string) =>
  REMINDER_META[kind] ?? { href: "/", Icon: CalendarBlankIcon };

/**
 * Reminder titles come from the server in English ("Listrik due"). In Indonesian the known shapes are
 * rewritten around the item's name; anything else is shown as sent.
 */
const TITLE_PATTERNS: [RegExp, string][] = [
  [/^Period: gentle mode$/, "Period: gentle mode"],
  [/^Period expected in (\d+) day\(s\)$/, "Period expected in {1} day(s)"],
  [/^PMS days$/, "PMS days"],
  [/^Fertile window$/, "Fertile window"],
  [/^(.+) \((\d+) yr\)$/, "{1} ({2} yr)"],
  [/^Use (.+) soon$/, "Use {1} soon"],
  [/^(.+) warranty ends$/, "{1} warranty ends"],
  [/^(.+) service due$/, "{1} service due"],
  [/^(.+): your turn$/, "{1}: your turn"],
  [/^(.+) is due$/, "{1} is due"],
  [/^(.+): over budget \((\d+)%\)$/, "{1}: over budget ({2}%)"],
  [/^(.+): (\d+)% of budget used$/, "{1}: {2}% of budget used"],
  [/^(.+) expected$/, "{1} expected"],
  [/^(.+) expires$/, "{1} expires"],
  [/^(.+) expired$/, "{1} expired"],
  [/^(.+) due$/, "{1} due"],
];

export function reminderTitle(r: { title: string }): string {
  for (const [re, key] of TITLE_PATTERNS) {
    const m = re.exec(r.title);
    if (m) return t(key).replace(/\{(\d)\}/g, (_, i: string) => m[Number(i)]);
  }
  return r.title;
}
