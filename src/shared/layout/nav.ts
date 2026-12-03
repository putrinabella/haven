import { t } from "@/shared/i18n";
import {
  CalendarBlankIcon,
  FlowerIcon,
  ForkKnifeIcon,
  GearIcon,
  HouseIcon,
  ListChecksIcon,
  SparkleIcon,
  SquaresFourIcon,
  TelevisionIcon,
  WalletIcon,
  type Icon,
} from "@phosphor-icons/react";

export interface NavItem {
  href: string;
  label: string;
  Icon: Icon;
}

/** Bottom nav on phones (and the first group of the sidebar). Same five tabs as the prototype. */
export const MAIN_TABS: NavItem[] = [
  { href: "/", label: "Home", Icon: HouseIcon },
  { href: "/calendar", label: "Calendar", Icon: CalendarBlankIcon },
  { href: "/cycle", label: "Cycle", Icon: FlowerIcon },
  { href: "/finance", label: "Finance", Icon: WalletIcon },
  { href: "/more", label: "More", Icon: SquaresFourIcon },
];

/** Modules reached from More on phones; listed directly in the sidebar on tablet/desktop. */
export const MODULES: (NavItem & { color: string; ink: string })[] = [
  {
    href: "/beauty",
    label: "Beauty",
    Icon: SparkleIcon,
    color: "var(--color-blush)",
    ink: "var(--color-terra)",
  },
  {
    href: "/food",
    label: "Food",
    Icon: ForkKnifeIcon,
    color: "var(--color-butter)",
    ink: "var(--color-gold-ink)",
  },
  {
    href: "/life",
    label: "Life",
    Icon: ListChecksIcon,
    color: "var(--color-mint)",
    ink: "var(--color-forest)",
  },
  {
    href: "/assets",
    label: "Assets",
    Icon: TelevisionIcon,
    color: "var(--color-mist)",
    ink: "var(--color-slate)",
  },
  {
    href: "/settings",
    label: "Settings",
    Icon: GearIcon,
    color: "var(--color-mist)",
    ink: "var(--color-slate)",
  },
];

/** Sub tabs per screen (the chips under the header), from the prototype. Value goes in `?tab=`. */
/**
 * Old `?tab=` values that now live inside another tab, so saved links and sent notifications still
 * land in the right place. (Finance "chores" moved to Life; FinanceScreen redirects it.)
 */
export const TAB_ALIASES: Record<string, Record<string, string>> = {
  "/finance": { savings: "pockets", auto: "bills" },
};

export const SUB_TABS: Record<string, [value: string, label: string][]> = {
  "/cycle": [
    ["phase", "Today"],
    ["guide", "For Partner"],
    ["log", "Log"],
    ["rem", "Reminders"],
  ],
  "/finance": [
    ["overview", "Overview"],
    ["tx", "Transactions"],
    ["pockets", "Pockets & Savings"],
    ["bills", "Bills & Recurring"],
    ["money", "Our Money"],
  ],
  "/beauty": [
    ["stock", "Stock & Routine"],
    ["cats", "Categories"],
    ["stores", "Stores"],
    ["wish", "Wishlist"],
  ],
  "/food": [
    ["log", "Food Log"],
    ["visit", "Want to Visit"],
    ["recipes", "Recipes"],
    ["plan", "Meal Plan"],
    ["pantry", "Pantry"],
  ],
  "/life": [
    ["todo", "To-Do"],
    ["chores", "Chores"],
    ["buy", "Buy List"],
    ["events", "Events"],
    ["notes", "Notes"],
    ["mem", "Memories"],
  ],
  "/assets": [
    ["list", "Assets"],
    ["svc", "Service"],
    ["warr", "Warranty"],
    ["label", "QR labels"],
  ],
};

const TITLES: Record<string, string> = {
  "/": "Haven",
  "/calendar": "Calendar",
  "/cycle": "Cycle",
  "/finance": "Finance",
  "/more": "More",
  "/beauty": "Beauty",
  "/food": "Food",
  "/life": "Life",
  "/assets": "Assets",
  "/settings": "Settings",
  "/activity": "Activity",
};

/** "/finance/bills/123" -> "/finance" */
export const sectionOf = (pathname: string) =>
  "/" + (pathname.split("/")[1] ?? "");

export const titleOf = (pathname: string) =>
  t(TITLES[sectionOf(pathname)] ?? "Haven");

/** Module pages show a back button to More on phones (they are not bottom-nav tabs). */
export const isModule = (pathname: string) =>
  MODULES.some((m) => m.href === sectionOf(pathname));

/** Which bottom tab is lit: module pages light "More". */
export const activeTab = (pathname: string) =>
  isModule(pathname) ? "/more" : sectionOf(pathname);
