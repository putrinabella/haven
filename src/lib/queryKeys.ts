import { createQueryKeys } from "./queryKeyFactory";

/**
 * Every query key in the app, by module and resource. The first part is the module, so a save in
 * one module refreshes all of its lists (see useRefresh).
 */
export const queryKeys = {
  session: {
    me: createQueryKeys("me", "account"),
    households: createQueryKeys("households", "mine"),
    reminders: createQueryKeys("reminders", "due"),
  },
  home: {
    dashboard: createQueryKeys("home", "dashboard"),
    activity: createQueryKeys("activity", "feed"),
  },
  search: createQueryKeys("search", "hits"),
  calendar: { items: createQueryKeys("calendar", "items") },
  household: {
    members: createQueryKeys("household", "members"),
    invites: createQueryKeys("household", "invites"),
    trash: createQueryKeys("household", "trash"),
  },
  settings: {
    profile: createQueryKeys("settings", "profile"),
    preferences: createQueryKeys("settings", "preferences"),
  },
  life: {
    tasks: createQueryKeys("life", "tasks"),
    buyItems: createQueryKeys("life", "buy-items"),
    events: createQueryKeys("life", "events"),
    notes: createQueryKeys("life", "notes"),
    memories: createQueryKeys("life", "memories"),
    chores: createQueryKeys("life", "chores"),
  },
  finance: {
    accounts: createQueryKeys("finance", "accounts"),
    pockets: createQueryKeys("finance", "pockets"),
    categories: createQueryKeys("finance", "categories"),
    goals: createQueryKeys("finance", "goals"),
    summary: createQueryKeys("finance", "summary"),
    transactions: createQueryKeys("finance", "transactions"),
    transfers: createQueryKeys("finance", "transfers"),
    bills: createQueryKeys("finance", "bills"),
    incomePlans: createQueryKeys("finance", "income-plans"),
    overview: createQueryKeys("finance", "overview"),
    recurring: createQueryKeys("finance", "recurring"),
  },
  food: {
    logs: createQueryKeys("food", "logs"),
    places: createQueryKeys("food", "places"),
    recipes: createQueryKeys("food", "recipes"),
    mealPlan: createQueryKeys("food", "meal-plan"),
    pantry: createQueryKeys("food", "pantry"),
  },
  beauty: {
    products: createQueryKeys("beauty", "products"),
    units: createQueryKeys("beauty", "units"),
    categories: createQueryKeys("beauty", "categories"),
    brands: createQueryKeys("beauty", "brands"),
    wishlist: createQueryKeys("beauty", "wishlist"),
    spend: createQueryKeys("beauty", "spend"),
  },
  assets: { assets: createQueryKeys("assets", "assets") },
  cycle: {
    profile: createQueryKeys("cycle", "profile"),
    today: createQueryKeys("cycle", "today"),
    periods: createQueryKeys("cycle", "periods"),
    logs: createQueryKeys("cycle", "logs"),
    intimacy: createQueryKeys("cycle", "intimacy"),
  },
} as const;
