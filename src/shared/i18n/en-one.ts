/**
 * English singular forms, used when `n` is 1: t("{n} items", { n: 1 }) gives "1 item". Indonesian
 * nouns have no plural, so id.ts needs only the plural key.
 */
export const EN_ONE: Record<string, string> = {
  "+{n} points": "+{n} point",
  "{n} active accounts": "{n} active account",
  "Trash emptied: {n} items erased for good":
    "Trash emptied: {n} item erased for good",
  "Estimated total ({n} items)": "Estimated total ({n} item)",
  "every {n} days": "every day",
  "Every {n} months · last": "Every month · last",
  "in {n} days": "in {n} day",
  "in {n} months": "in {n} month",
  "in {n} years": "in {n} year",
  "Print {n} labels": "Print {n} label",
  "Send {n} missing ingredients to the Buy List":
    "Send {n} missing ingredient to the Buy List",
  "Service {n} days late": "Service {n} day late",
  "Your partner gets a notification when you send the heads-up ({n} days before the period).":
    "Your partner gets a notification when you send the heads-up ({n} day before the period).",
  "{n} active reminders": "{n} active reminder",
  "{n} days": "{n} day",
  "{n} days ago": "{n} day ago",
  "{n} days late": "{n} day late",
  "{n} ingredients": "{n} ingredient",
  "{n} ingredients missing": "{n} ingredient missing",
  "{n} items": "{n} item",
  "{n} months ago": "{n} month ago",
  "{n} points this week. Invite your partner to see how chores are shared.":
    "{n} point this week. Invite your partner to see how chores are shared.",
  "{n} points": "{n} point",
  "{n} products": "{n} product",
  "{n} products running low": "{n} product running low",
  "{n} services": "{n} service",
  "{n} stars": "{n} star",
  "{n} transactions": "{n} transaction",
  "{n} years ago": "{n} year ago",
};

/** The few Indonesian phrases that read differently for one: "tiap hari", not "tiap 1 hari". */
export const ID_ONE: Record<string, string> = {
  "every {n} days": "tiap hari",
  "Every {n} months · last": "Tiap bulan · terakhir",
};
