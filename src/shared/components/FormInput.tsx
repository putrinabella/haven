"use client";

import { useId, useState, type ElementType, type ReactNode } from "react";
import { CheckIcon, EyeIcon, EyeSlashIcon } from "@phosphor-icons/react";
import { tx } from "@/shared/i18n";
import { formatMoney } from "@/shared/utils/format";
import { moneyDisplay, moneyParse } from "@/shared/utils/money-input";

/*
 * The app's form input. One component for every kind of field, so labels, hints, errors and focus
 * look the same everywhere and follow the chosen design style. Labels, placeholders, hints and option
 * labels are translated here (like the other shared widgets), so callers may pass the English text.
 *
 *   <FormInput label="Email" type="email" value={email} onChange={(v) => setEmail(String(v))} />
 *
 * Custom pickers (icons, colours, photos) use <FormField> for the same label / hint / error frame.
 */

/** Everything a field can hold: text, numbers, toggles, or a file. */
export type FormValue = string | number | boolean | File | null | undefined;

export type ChoiceOption = {
  value: string;
  label: string;
  /** Radio only: a description, emoji or image turns the choices into cards. */
  description?: string;
  emoji?: string;
  image?: string;
  disabled?: boolean;
};
type OptionGroup = { label: string; options: ChoiceOption[] };
export type FormOption = string | ChoiceOption | OptionGroup;

export type FormInputType =
  | "text"
  | "email"
  | "password"
  | "tel"
  | "url"
  | "search"
  | "number"
  | "money"
  | "date"
  | "month"
  | "time"
  | "datetime"
  | "textarea"
  | "select"
  | "radio"
  | "checkbox"
  | "switch"
  | "file";

export type FormInputProps = {
  label: string;
  /** Keep the label for screen readers only. */
  hideLabel?: boolean;
  type?: FormInputType;
  value?: FormValue;
  onChange?: (value: FormValue) => void;
  name?: string;
  id?: string;
  options?: FormOption[];
  required?: boolean;
  placeholder?: string;
  min?: number | string;
  max?: number | string;
  step?: number | string;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  disabled?: boolean;
  readOnly?: boolean;
  autoComplete?: string;
  autoFocus?: boolean;
  /** Phosphor icon shown inside text-like inputs. */
  icon?: ElementType;
  /** Text inputs: values offered while typing (the phone's suggestion bar); any other text is fine too. */
  suggestions?: string[];
  helpText?: ReactNode;
  error?: string | string[];
  rows?: number;
  /** File input: accepted types ("image/*"). */
  accept?: string;
  /** Date inputs: block days before / after today. */
  disablePast?: boolean;
  disableFuture?: boolean;
  className?: string;
};

export const inputClass =
  "hv-input w-full rounded-2xl border border-line bg-surf px-3.5 py-2.5 text-sm text-ink transition-colors placeholder:text-slate/60 focus:border-forest focus:ring-2 focus:ring-forest/20 disabled:opacity-60 [&[readonly]]:bg-mist/50 aria-invalid:border-terra aria-invalid:focus:ring-terra/20";

/* ---------------------------------------------------------------- frame */

export function FormField({
  label,
  htmlFor,
  required,
  hideLabel,
  helpText,
  error,
  errorId,
  helpId,
  className = "",
  children,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hideLabel?: boolean;
  helpText?: ReactNode;
  error?: string | string[];
  errorId?: string;
  helpId?: string;
  className?: string;
  children: ReactNode;
}) {
  const errors = error ? [error].flat().filter(Boolean) : [];
  // A <label> needs a target; groups (radio, pickers) get a plain caption instead.
  const Caption = htmlFor ? "label" : "span";
  return (
    <div className={className}>
      {label && (
        <Caption
          htmlFor={htmlFor}
          className={
            hideLabel ? "sr-only" : "mb-1.5 block text-xs font-bold text-slate"
          }
        >
          {tx(label)}
          {required && (
            <span className="text-terra" aria-hidden>
              {" "}
              *
            </span>
          )}
        </Caption>
      )}
      {children}
      {helpText && (
        <p id={helpId} className="mt-1 text-xs text-slate">
          {tx(helpText)}
        </p>
      )}
      {errors.length > 0 && (
        <div id={errorId} role="alert">
          {errors.map((m) => (
            <p key={m} className="mt-1 text-xs font-semibold text-terra">
              {m}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- helpers */

const toChoices = (options: FormOption[] = []): ChoiceOption[] =>
  options.flatMap((o) =>
    typeof o === "string"
      ? [{ value: o, label: o }]
      : "options" in o
        ? o.options
        : [o],
  );

const today = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const NATIVE_TYPE: Partial<Record<FormInputType, string>> = {
  datetime: "datetime-local",
  money: "text",
};

/* ---------------------------------------------------------------- input */

export default function FormInput(props: FormInputProps) {
  const {
    label,
    hideLabel,
    type = "text",
    value,
    onChange,
    required,
    helpText,
    error,
    className = "",
  } = props;
  const autoId = useId();
  const id = props.id ?? autoId;
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const hasError = Boolean(error && [error].flat().some(Boolean));
  const describedBy =
    [helpText && helpId, hasError && errorId].filter(Boolean).join(" ") ||
    undefined;

  // Toggles carry their label inline; everything else uses the frame's caption.
  if (type === "checkbox" || type === "switch")
    return (
      <FormField
        label=""
        helpText={helpText}
        error={error}
        helpId={helpId}
        errorId={errorId}
        className={className}
      >
        <Toggle {...props} id={id} describedBy={describedBy} />
      </FormField>
    );

  // Money shows the amount as it will be saved under the input.
  const amount =
    type === "money" && value !== "" && value != null
      ? formatMoney(String(value))
      : null;
  const help =
    amount && helpText ? (
      <>
        {amount} · {tx(helpText)}
      </>
    ) : (
      (amount ?? helpText)
    );

  return (
    <FormField
      label={label}
      htmlFor={type === "radio" ? undefined : id}
      required={required}
      hideLabel={hideLabel}
      helpText={help}
      error={error}
      helpId={helpId}
      errorId={errorId}
      className={className}
    >
      {type === "radio" ? (
        <Choices {...props} describedBy={describedBy} />
      ) : (
        <Control
          {...props}
          id={id}
          invalid={hasError}
          describedBy={describedBy}
          onChange={onChange}
        />
      )}
    </FormField>
  );
}

type Inner = FormInputProps & {
  id?: string;
  invalid?: boolean;
  describedBy?: string;
};

function Control({
  type = "text",
  id,
  name,
  value,
  onChange,
  options,
  required,
  placeholder,
  min,
  max,
  step,
  minLength,
  maxLength,
  pattern,
  disabled,
  readOnly,
  autoComplete,
  autoFocus,
  icon: Icon,
  suggestions,
  rows = 4,
  accept,
  disablePast,
  disableFuture,
  invalid,
  describedBy,
}: Inner) {
  const [reveal, setReveal] = useState(false);
  const str =
    typeof value === "string" || typeof value === "number" ? String(value) : "";
  const common = {
    id,
    name,
    required,
    disabled,
    readOnly,
    autoFocus,
    "aria-invalid": invalid || undefined,
    "aria-describedby": describedBy,
  };

  if (type === "textarea")
    return (
      <textarea
        {...common}
        rows={rows}
        value={str}
        placeholder={tx(placeholder)}
        minLength={minLength}
        maxLength={maxLength}
        onChange={(e) => onChange?.(e.target.value)}
        className={`${inputClass} resize-y`}
      />
    );

  if (type === "select") {
    const groups = (options ?? []).filter(
      (o): o is OptionGroup => typeof o === "object" && "options" in o,
    );
    const item = (o: ChoiceOption) => (
      <option key={o.value} value={o.value} disabled={o.disabled}>
        {tx(o.label)}
      </option>
    );
    return (
      <select
        {...common}
        value={str}
        onChange={(e) => onChange?.(e.target.value)}
        className={`${inputClass} appearance-none bg-[length:12px] bg-[right_1rem_center] bg-no-repeat pr-9`}
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%2368706a' stroke-width='1.8' stroke-linecap='round'/%3E%3C/svg%3E\")",
        }}
      >
        {required ? (
          !str && (
            <option value="" disabled>
              {tx(placeholder ?? "Choose…")}
            </option>
          )
        ) : (
          <option value="">{tx(placeholder ?? "—")}</option>
        )}
        {groups.length
          ? groups.map((g) => (
              <optgroup key={g.label} label={tx(g.label)}>
                {g.options.map(item)}
              </optgroup>
            ))
          : toChoices(options).map(item)}
      </select>
    );
  }

  if (type === "file")
    return (
      <input
        {...common}
        type="file"
        accept={accept}
        onChange={(e) => onChange?.(e.target.files?.[0] ?? null)}
        className={`${inputClass} py-2 file:mr-3 file:rounded-full file:border-0 file:bg-sage/60 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-forest`}
      />
    );

  const isPassword = type === "password";
  const isMoney = type === "money";
  const isDate = type === "date";
  const lead = isMoney ? "Rp" : null;
  const listId = suggestions?.length && id ? `${id}-suggestions` : undefined;

  return (
    <div className="relative">
      {listId && (
        <datalist id={listId}>
          {suggestions!.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      )}
      {(Icon || lead) && (
        <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-bold text-slate">
          {Icon ? <Icon size={18} aria-hidden /> : lead}
        </span>
      )}
      <input
        {...common}
        type={isPassword && reveal ? "text" : (NATIVE_TYPE[type] ?? type)}
        value={isMoney ? moneyDisplay(str) : str}
        placeholder={tx(placeholder)}
        inputMode={isMoney ? "decimal" : undefined}
        autoComplete={autoComplete}
        min={isDate && disablePast ? today() : min}
        max={isDate && disableFuture ? today() : max}
        step={step}
        minLength={minLength}
        maxLength={maxLength}
        pattern={pattern}
        list={listId}
        onChange={(e) =>
          onChange?.(isMoney ? moneyParse(e.target.value) : e.target.value)
        }
        className={`${inputClass} ${Icon || lead ? "pl-10" : ""} ${isPassword ? "pr-11" : ""}`}
      />
      {isPassword && (
        <button
          type="button"
          onClick={() => setReveal((r) => !r)}
          aria-label={tx(reveal ? "Hide password" : "Show password")}
          aria-pressed={reveal}
          className="tap absolute inset-y-0 right-1.5 my-auto grid hit h-8 w-8 place-items-center rounded-full text-slate hover:text-ink"
        >
          {reveal ? <EyeSlashIcon size={18} /> : <EyeIcon size={18} />}
        </button>
      )}
    </div>
  );
}

/** Checkbox and switch: a tappable row with the label inline. */
function Toggle({
  type,
  id,
  name,
  label,
  value,
  onChange,
  disabled,
  required,
  describedBy,
}: Inner) {
  const on = Boolean(value);
  return (
    <label
      htmlFor={id}
      className={`flex cursor-pointer items-center gap-3 rounded-2xl border border-line bg-surf px-3.5 py-2.5 ${disabled ? "opacity-60" : ""}`}
    >
      {type === "checkbox" && (
        <span
          aria-hidden
          className="ck grid h-6 w-6 flex-none place-items-center rounded-full border-2 border-sage"
          data-on={on || undefined}
        >
          {on && <CheckIcon className="h-3.5 w-3.5" weight="bold" />}
        </span>
      )}
      <span className="flex-1 text-sm font-semibold">
        {tx(label)}
        {required && <span className="text-terra"> *</span>}
      </span>
      <input
        id={id}
        name={name}
        type="checkbox"
        role={type === "switch" ? "switch" : undefined}
        checked={on}
        disabled={disabled}
        aria-describedby={describedBy}
        onChange={(e) => onChange?.(e.target.checked)}
        className={
          type === "switch" ? "toggle toggle-success toggle-sm" : "sr-only"
        }
      />
    </label>
  );
}

/** Radio: pills for short choices, cards when options carry a description, emoji or image. */
function Choices({
  label,
  name,
  value,
  onChange,
  options,
  disabled,
  describedBy,
}: Inner) {
  const groupName = useId();
  const choices = toChoices(options);
  const cards = choices.some((o) => o.description || o.emoji || o.image);
  return (
    <div
      role="radiogroup"
      aria-label={tx(label)}
      aria-describedby={describedBy}
      className={cards ? "grid gap-2 sm:grid-cols-2" : "flex flex-wrap gap-2"}
    >
      {choices.map((o) => {
        const on = String(value ?? "") === o.value;
        return (
          <label
            key={o.value}
            className={`tap cursor-pointer border text-sm font-bold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-forest/30 ${
              cards
                ? "flex items-center gap-3 rounded-2xl p-3 text-left"
                : "rounded-full px-4 py-2"
            } ${on ? "border-forest bg-forest text-white" : "border-line bg-surf text-slate"} ${disabled || o.disabled ? "pointer-events-none opacity-50" : ""}`}
          >
            <input
              type="radio"
              name={name ?? groupName}
              value={o.value}
              checked={on}
              disabled={disabled || o.disabled}
              onChange={() => onChange?.(o.value)}
              className="sr-only"
            />
            {o.image ? (
              // eslint-disable-next-line @next/next/no-img-element -- tiny avatar from any host
              <img
                src={o.image}
                alt=""
                className="h-9 w-9 flex-none rounded-full object-cover"
              />
            ) : (
              o.emoji && (
                <span className="text-xl" aria-hidden>
                  {o.emoji}
                </span>
              )
            )}
            <span className="min-w-0">
              <span className="block">{tx(o.label)}</span>
              {cards && o.description && (
                <span
                  className={`block text-xs font-semibold ${on ? "text-white/80" : "text-slate"}`}
                >
                  {tx(o.description)}
                </span>
              )}
            </span>
          </label>
        );
      })}
    </div>
  );
}
