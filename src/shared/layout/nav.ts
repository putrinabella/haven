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
    color: "#F6E0D8",
    ink: "#C86D51",
  },
  {
    href: "/food",
    label: "Food",
    Icon: ForkKnifeIcon,
    color: "#F3E6CC",
    ink: "#8A6420",
  },
  {
    href: "/life",
    label: "Life",
    Icon: ListChecksIcon,
    color: "#DDE6D3",
    ink: "#3F6B47",
  },
  {
    href: "/assets",
    label: "Aset",
    Icon: TelevisionIcon,
    color: "#E9ECE6",
    ink: "#68706A",
  },
  {
    href: "/settings",
    label: "Pengaturan",
    Icon: GearIcon,
    color: "#E9ECE6",
    ink: "#68706A",
  },
];

/** Sub tabs per screen (the chips under the header), from the prototype. Value goes in `?tab=`. */
export const SUB_TABS: Record<string, [value: string, label: string][]> = {
  "/cycle": [
    ["phase", "Today"],
    ["guide", "For Partner"],
    ["log", "Log"],
    ["rem", "Reminders"],
  ],
  "/finance": [
    ["overview", "Overview"],
    ["pockets", "Pockets"],
    ["tx", "Transactions"],
    ["savings", "Savings"],
    ["bills", "Bills"],
    ["money", "Our Money"],
    ["chores", "Chores"],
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
    ["buy", "Buy List"],
    ["events", "Events"],
    ["notes", "Notes"],
    ["mem", "Memories"],
  ],
  "/assets": [
    ["list", "Aset"],
    ["svc", "Servis"],
    ["warr", "Garansi"],
    ["label", "Label QR"],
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
  "/assets": "Aset",
  "/settings": "Pengaturan",
  "/activity": "Aktivitas",
};

/** "/finance/bills/123" -> "/finance" */
export const sectionOf = (pathname: string) =>
  "/" + (pathname.split("/")[1] ?? "");

export const titleOf = (pathname: string) =>
  TITLES[sectionOf(pathname)] ?? "Haven";

/** Module pages show a back button to More on phones (they are not bottom-nav tabs). */
export const isModule = (pathname: string) =>
  MODULES.some((m) => m.href === sectionOf(pathname));

/** Which bottom tab is lit: module pages light "More". */
export const activeTab = (pathname: string) =>
  isModule(pathname) ? "/more" : sectionOf(pathname);
