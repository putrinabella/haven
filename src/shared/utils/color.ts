/*
 * daisyUI colour names mapped onto Haven's palette, so components written for daisyUI themes
 * ("primary", "error" ...) look right here. The classes are the ones themes.css restyles per style
 * pack (Minimal, Brutal, Glass, Swiss), so buttons follow the chosen look automatically.
 */

export type DaisyColor =
  | "primary"
  | "secondary"
  | "accent"
  | "info"
  | "success"
  | "warning"
  | "error"
  | "neutral";

const BUTTON: Record<DaisyColor, string> = {
  primary: "bg-forest text-white hover:bg-forest-deep",
  secondary: "bg-sage/60 text-forest hover:bg-sage/80",
  accent: "bg-sage/60 text-forest hover:bg-sage/80",
  success: "bg-sage/60 text-forest hover:bg-sage/80",
  info: "bg-mist text-slate hover:text-ink",
  warning: "bg-butter text-gold-ink hover:bg-butter/80",
  error: "bg-blush text-terra hover:bg-blush/80",
  neutral: "border border-line bg-surf text-slate hover:text-ink",
};

/** Background and text classes for a button in this colour. */
export const getButtonColorClass = (color: DaisyColor = "primary") =>
  BUTTON[color];
