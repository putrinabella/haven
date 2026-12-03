"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ElementType,
} from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Transition,
  type Variants,
} from "framer-motion";
import {
  CheckCircleIcon,
  InfoIcon,
  QuestionIcon,
  WarningIcon,
  XCircleIcon,
} from "@phosphor-icons/react";
import { t } from "@/shared/i18n";
import { getButtonColorClass, type DaisyColor } from "@/shared/utils/color";
import type { AlertOptions, AlertResult } from "@/shared/utils/showAlert";
import { CopyButton } from "./CopyButton";
import FormInput from "./FormInput";

/*
 * The alert / confirm dialog behind showAlert() (src/shared/utils/showAlert.tsx). Built from Haven's
 * own pieces (hv-card, the bg-forest / bg-blush ... button colours, .bar), so themes.css restyles it
 * for every style pack, and its entrance animation follows the pack too.
 */

export interface AlertProps extends AlertOptions {
  onResolve: (result: AlertResult) => void;
}

const ICONS: Record<
  NonNullable<AlertOptions["icon"]>,
  [ElementType, string]
> = {
  success: [CheckCircleIcon, "bg-mint text-forest"],
  error: [XCircleIcon, "bg-blush text-terra"],
  warning: [WarningIcon, "bg-butter text-gold-ink"],
  info: [InfoIcon, "bg-mist text-slate"],
  question: [QuestionIcon, "bg-mist text-slate"],
};

const POSITION: Record<NonNullable<AlertOptions["position"]>, string> = {
  top: "items-start justify-center",
  "top-start": "items-start justify-start",
  "top-end": "items-start justify-end",
  center: "items-center justify-center",
  "center-start": "items-center justify-start",
  "center-end": "items-center justify-end",
  bottom: "items-end justify-center",
  "bottom-start": "items-end justify-start",
  "bottom-end": "items-end justify-end",
};

type Style = "minimal" | "brutal" | "glass" | "swiss";

/** How the panel enters and leaves, per style pack (Settings → Appearance). */
const MOTION: Record<Style, { panel: Variants; transition: Transition }> = {
  // Soft and rounded: a gentle pop.
  minimal: {
    panel: {
      hidden: { opacity: 0, scale: 0.92, y: 8 },
      shown: { opacity: 1, scale: 1, y: 0 },
    },
    transition: { type: "spring", stiffness: 380, damping: 30 },
  },
  // Thick lines, hard shadows: drops in with a little tilt and snaps into place.
  brutal: {
    panel: {
      hidden: { opacity: 0, y: -28, rotate: -2 },
      shown: { opacity: 1, y: 0, rotate: 0 },
    },
    transition: { type: "spring", stiffness: 700, damping: 24 },
  },
  // Translucent and frosted: comes into focus.
  glass: {
    panel: {
      hidden: { opacity: 0, scale: 0.97, filter: "blur(10px)" },
      shown: { opacity: 1, scale: 1, filter: "blur(0px)" },
    },
    transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
  },
  // Tidy and square: a short, straight slide.
  swiss: {
    panel: {
      hidden: { opacity: 0, y: 14 },
      shown: { opacity: 1, y: 0 },
    },
    transition: { duration: 0.16, ease: "linear" },
  },
};

const FADE: Variants = { hidden: { opacity: 0 }, shown: { opacity: 1 } };

const currentStyle = (): Style => {
  const s = document.documentElement.dataset.style;
  return s === "brutal" || s === "glass" || s === "swiss" ? s : "minimal";
};

const buttonCls = (color: DaisyColor, extra = "") =>
  `tap inline-flex min-w-[7rem] flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-bold disabled:pointer-events-none disabled:opacity-50 ${getButtonColorClass(color)} ${extra}`;

export default function Swal({
  onResolve,
  title,
  text,
  content,
  footer,
  icon,
  position = "center",
  showConfirmButton = true,
  showCancelButton = false,
  confirmButtonText = "OK",
  cancelButtonText = "Cancel",
  confirmButtonColor = "primary",
  cancelButtonColor = "neutral",
  timer,
  timerProgressBar = false,
  reverseButtons = false,
  verifyText,
  input,
  inputPlaceholder,
  inputValidator,
  extraButtonPath,
  extraButtonText,
  extraButtonOnClick,
  extraButtonColor = "warning",
  copyableText,
  copyLabel = "Copy",
  allowOutsideClick,
}: AlertProps) {
  const [open, setOpen] = useState(true);
  const [progress, setProgress] = useState(0);
  const [inputValue, setInputValue] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const result = useRef<AlertResult>(false);
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const textId = useId();
  const reduce = useReducedMotion();
  const [style] = useState(currentStyle);
  const anim = MOTION[style];

  const close = useCallback(
    (confirmed: boolean) => {
      if (confirmed && input === "text" && inputValidator) {
        const error = inputValidator(inputValue);
        if (error) return setInputError(error);
      }
      result.current = confirmed && input === "text" ? inputValue : confirmed;
      setOpen(false); // resolves once the exit animation is done
    },
    [input, inputValidator, inputValue],
  );
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  }, [close]);

  // Timer: closes as confirmed, like SweetAlert; the bar shows the time left.
  useEffect(() => {
    if (!timer) return;
    let start: number | null = null;
    let raf = 0;
    const tick = (now: number) => {
      start ??= now;
      const elapsed = now - start;
      setProgress(Math.min((elapsed / timer) * 100, 100));
      if (elapsed < timer) raf = requestAnimationFrame(tick);
      else closeRef.current(true);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [timer]);

  // Dialog basics: lock page scroll, focus the safe choice, Escape cancels, focus returns after.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current
      ?.querySelector<HTMLElement>("input, [data-autofocus], button")
      ?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current(false);
      if (e.key === "Tab" && panel.current) {
        // Keep Tab inside the dialog.
        const items = panel.current.querySelectorAll<HTMLElement>(
          "button:not([disabled]), a[href], input",
        );
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
      before?.focus?.();
    };
  }, []);

  const [Icon, iconTone] = icon ? ICONS[icon] : [null, ""];
  const confirmDisabled = verifyText ? inputValue !== verifyText : false;
  // Typing something (a verify word, an input) shouldn't be thrown away by a stray tap.
  const outsideCloses = allowOutsideClick ?? !(verifyText || input);

  const buttons = useMemo(() => {
    const list = [];
    if (showCancelButton)
      list.push(
        <button
          key="cancel"
          type="button"
          data-autofocus
          className={buttonCls(cancelButtonColor)}
          onClick={() => close(false)}
        >
          {t(cancelButtonText)}
        </button>,
      );
    if (extraButtonText && extraButtonPath)
      list.push(
        <a
          key="extra-path"
          href={extraButtonPath}
          download={extraButtonPath.split("/").pop() || true}
          className={buttonCls(extraButtonColor)}
        >
          {t(extraButtonText)}
        </a>,
      );
    if (extraButtonText && extraButtonOnClick)
      list.push(
        <button
          key="extra-click"
          type="button"
          className={buttonCls(extraButtonColor)}
          onClick={extraButtonOnClick}
        >
          {t(extraButtonText)}
        </button>,
      );
    if (showConfirmButton)
      list.push(
        <button
          key="confirm"
          type="button"
          disabled={confirmDisabled}
          className={buttonCls(confirmButtonColor)}
          onClick={() => close(true)}
        >
          {t(confirmButtonText)}
        </button>,
      );
    return reverseButtons ? list.reverse() : list;
  }, [
    showCancelButton,
    showConfirmButton,
    cancelButtonColor,
    cancelButtonText,
    confirmButtonColor,
    confirmButtonText,
    confirmDisabled,
    extraButtonText,
    extraButtonPath,
    extraButtonOnClick,
    extraButtonColor,
    reverseButtons,
    close,
  ]);

  return (
    <AnimatePresence onExitComplete={() => onResolve(result.current)}>
      {open && (
        <motion.div
          key="overlay"
          variants={FADE}
          initial="hidden"
          animate="shown"
          exit="hidden"
          transition={{ duration: 0.18 }}
          className={`hv-alert-overlay fixed inset-0 z-[90] flex bg-ink/35 p-4 backdrop-blur-sm ${POSITION[position]}`}
          onClick={() => outsideCloses && close(false)}
        >
          <motion.div
            ref={panel}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            aria-describedby={text ? textId : undefined}
            variants={reduce ? FADE : anim.panel}
            initial="hidden"
            animate={{
              ...(reduce ? FADE.shown : anim.panel.shown),
              transition: reduce ? { duration: 0.12 } : anim.transition,
            }}
            // Leaving is always quick, whatever the style: the answer shouldn't wait on an animation.
            exit={{
              ...(reduce ? FADE.hidden : anim.panel.hidden),
              transition: { duration: 0.14, ease: "easeIn" },
            }}
            onClick={(e) => e.stopPropagation()}
            className="hv-card hv-alert relative w-full max-w-sm overflow-hidden p-6"
          >
            <div className="hv-alert-head flex flex-col items-center gap-2 text-center">
              {Icon && (
                <span
                  className={`hv-alert-icon mb-1 grid h-14 w-14 place-items-center rounded-2xl ${iconTone}`}
                >
                  <Icon size={30} weight="duotone" aria-hidden />
                </span>
              )}
              {title && (
                <h2 id={titleId} className="text-lg font-extrabold text-ink">
                  {title}
                </h2>
              )}
              {text && (
                <p
                  id={textId}
                  className="whitespace-pre-line text-sm text-slate"
                >
                  {text}
                </p>
              )}
            </div>

            {content && <div className="mt-3 text-sm">{content}</div>}

            {copyableText && (
              <div className="mt-4 flex items-center gap-2 rounded-2xl border border-line bg-mist/60 py-2 pl-4 pr-2">
                <span className="min-w-0 flex-1 truncate font-mono text-sm font-bold text-forest select-all">
                  {copyableText}
                </span>
                <CopyButton text={copyableText} label={copyLabel} />
              </div>
            )}

            {verifyText && (
              <FormInput
                className="mt-4"
                label={t('Type "{text}" to confirm', { text: verifyText })}
                value={inputValue}
                onChange={(v) => setInputValue(String(v ?? ""))}
                placeholder={verifyText}
              />
            )}

            {input === "text" && (
              <FormInput
                className="mt-4"
                label={inputPlaceholder || t("Type here…")}
                hideLabel
                value={inputValue}
                onChange={(v) => {
                  setInputValue(String(v ?? ""));
                  if (inputError) setInputError(null);
                }}
                placeholder={inputPlaceholder || t("Type here…")}
                error={inputError ?? undefined}
              />
            )}

            {footer && (
              <p className="mt-4 text-center text-xs text-slate">{footer}</p>
            )}

            {buttons.length > 0 && (
              <div className="hv-alert-actions mt-5 flex flex-wrap gap-2">
                {buttons}
              </div>
            )}

            {timer && timerProgressBar && (
              <div
                className="bar absolute inset-x-0 bottom-0 !h-1 !rounded-none"
                aria-hidden
              >
                <i
                  className="!rounded-none !transition-none"
                  style={{
                    width: `${100 - progress}%`,
                    background: "var(--color-forest)",
                  }}
                />
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
