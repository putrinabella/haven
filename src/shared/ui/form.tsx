"use client";
import { confirmAlert } from "@/shared/utils/showAlert";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { CaretDownIcon, TrashIcon } from "@phosphor-icons/react";
import ActionButton from "@/shared/components/ActionButton";
import FormInput, {
  FormField,
  type FormInputType,
} from "@/shared/components/FormInput";
import IconRenderer from "@/shared/components/IconRenderer";
import type { DeleteFn } from "@/shared/hooks/core/use-base-delete";
import { Sheet } from "@/shared/layout/Sheet";
import {
  ApiError,
  isOfflineError,
  OFFLINE_MESSAGE,
} from "@/shared/service/apiFetch";
import type { UploadKind } from "@/shared/utils/photo";
import { t } from "@/shared/i18n";
import { Stars } from "./kit";
import { PhotoInput } from "./PhotoInput";

/*
 * Schema-driven create/edit sheet. A screen describes its fields once; the sheet renders inputs, converts
 * values to what the API expects (money as decimal strings, dates as YYYY-MM-DD, timestamps as ISO) and shows
 * the API's field errors next to each input.
 */

export type Option = {
  value: string;
  label: string;
  /** Chips only: a colour dot shown before the label (note colours). */
  swatch?: string;
};

export type Field = {
  name: string;
  label: string;
  type?:
    | "text"
    | "textarea"
    | "money"
    | "number"
    | "date"
    | "datetime"
    | "time"
    | "select"
    | "chips"
    | "toggle"
    | "icon"
    | "color"
    | "rating"
    | "tags"
    | "photo";
  required?: boolean;
  /** Static options, or computed from the other values (categories filtered by type, ...). */
  options?: Option[] | ((values: Values) => Option[]);
  placeholder?: string;
  hint?: string;
  min?: number;
  max?: number;
  /** Half width on wider sheets (pairs up with the next half field). */
  half?: boolean;
  /** What an empty input sends: null (default, clears the value) or nothing at all. */
  empty?: "null" | "omit";
  /** Hide the field depending on the other values. */
  when?: (values: Values) => boolean;
  /** Icon choices for type "icon". */
  icons?: string[];
  /** Blob folder for type "photo". */
  upload?: UploadKind;
  /** Focus this input when the sheet opens (the one thing most people fill first). */
  autoFocus?: boolean;
  /** Tucked under "More details": optional extras most entries never need. */
  more?: boolean;
  /** Fields to clear when this one changes (e.g. the category when switching Expense/Income). */
  resets?: string[];
  /** Text fields: existing values to pick from while typing (brands, ...); new text is still allowed. */
  suggestions?: string[];
};

export type Values = Record<string, unknown>;

const COLORS = [
  "#3F6B47",
  "#6B9A6F",
  "#C86D51",
  "#D4A359",
  "#8A6420",
  "#B5546F",
  "#5B6F8A",
  "#68706A",
];

export const DEFAULT_ICONS = [
  "wallet",
  "basket",
  "house",
  "heart",
  "lightning",
  "piggy-bank",
  "car",
  "fork-knife",
  "coffee",
  "gift",
  "airplane",
  "graduation-cap",
  "first-aid",
  "game-controller",
  "t-shirt",
  "sparkle",
  "wifi-high",
  "drop",
  "phone",
  "receipt",
  "bank",
  "credit-card",
  "television",
  "paw-print",
];

/** API value -> what the input holds. */
function toInput(f: Field, v: unknown): unknown {
  if (v === null || v === undefined) {
    if (f.type === "toggle") return false;
    if (f.type === "tags") return "";
    return "";
  }
  switch (f.type) {
    case "money":
      return String(v).replace(/\.00$/, "");
    case "date":
      return String(v).slice(0, 10);
    case "datetime": {
      const d = new Date(String(v));
      const pad = (n: number) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }
    case "time":
      return String(v).slice(0, 5);
    case "tags":
      return Array.isArray(v) ? v.join(", ") : String(v);
    default:
      return v;
  }
}

/** Input -> API value; undefined means "leave it out". */
function toApi(f: Field, v: unknown): unknown {
  const blank = v === "" || v === null || v === undefined;
  if (f.type === "toggle") return !!v;
  if (f.type === "tags") {
    const list = String(v ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    return list;
  }
  if (blank) return f.empty === "omit" ? undefined : null;
  switch (f.type) {
    case "money":
      return String(v).replace(/[^\d.-]/g, "");
    case "number":
    case "rating":
      return Number(v);
    case "datetime":
      return new Date(String(v)).toISOString();
    case "text":
    case "textarea":
    case undefined:
      return String(v).trim() || (f.empty === "omit" ? undefined : null);
    default:
      return v;
  }
}

export function toFormValues(fields: Field[], data: Values = {}): Values {
  return Object.fromEntries(
    fields.map((f) => [f.name, toInput(f, data[f.name])]),
  );
}

export function fromFormValues(fields: Field[], values: Values): Values {
  const out: Values = {};
  for (const f of fields) {
    if (f.when && !f.when(values)) continue;
    const v = toApi(f, values[f.name]);
    if (v !== undefined) out[f.name] = v;
  }
  return out;
}

const errorText = (e: unknown) =>
  isOfflineError(e)
    ? t(OFFLINE_MESSAGE)
    : e instanceof ApiError
      ? e.status === 409
        ? e.message || t("Something with that name already exists.")
        : e.status === 403
          ? t("You don't have access to this.")
          : e.status === 422 || e.status === 400
            ? t("Check the highlighted fields.")
            : e.message || t("Couldn't save.")
      : t("Couldn't save. Try again.");

const fieldErrorsOf = (e: unknown): Record<string, string[]> =>
  e instanceof ApiError ? (e.fieldErrors ?? {}) : {};

export interface FormSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  fields: Field[];
  /** Existing row (edit) or defaults (create). */
  initial?: object;
  submitLabel?: string;
  /** Receives API-ready values. Throw (or reject) to keep the sheet open and show the error. */
  onSubmit: (values: Values) => Promise<unknown>;
  /** From `useCrud().remove(id)`: undoable deletes happen at once, others ask first. */
  onDelete?: DeleteFn;
  /** Extra content under the fields (preview, explanation). */
  footer?: (values: Values) => ReactNode;
}

export function FormSheet(props: FormSheetProps) {
  return (
    <Sheet open={props.open} onClose={props.onClose} title={t(props.title)}>
      <FormBody {...props} />
    </Sheet>
  );
}

/** The form itself; mounted fresh each time the sheet opens (Sheet renders children only while open). */
function FormBody({
  onClose,
  fields,
  initial,
  submitLabel = "Save",
  onSubmit,
  onDelete,
  footer,
}: FormSheetProps) {
  const [values, setValues] = useState<Values>(() =>
    toFormValues(fields, initial as Values | undefined),
  );
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [error, setError] = useState<unknown>(null);
  /** Photos still uploading: saving now would drop them. */
  const [uploading, setUploading] = useState(0);
  const set = (f: Field, v: unknown) =>
    setValues((s) => ({
      ...s,
      ...Object.fromEntries((f.resets ?? []).map((n) => [n, ""])),
      [f.name]: v,
    }));
  const errs = fieldErrorsOf(error);
  const shown = fields.filter((f) => !f.when || f.when(values));
  const extras = shown.filter((f) => f.more);
  // Open from the start when editing a saved row that already has extras filled in (not for defaults).
  const [showMore, setShowMore] = useState(() => {
    const row = initial as Values | undefined;
    return (
      !!row?.id &&
      fields.some(
        (f) =>
          f.more &&
          f.type !== "toggle" &&
          row[f.name] != null &&
          row[f.name] !== "",
      )
    );
  });
  const formRef = useRef<HTMLFormElement>(null);
  const focusName = fields.find((f) => f.autoFocus)?.name;
  // <dialog> focuses its close button when it opens (after this effect), so wait a frame.
  useEffect(() => {
    if (!focusName) return;
    const id = requestAnimationFrame(() =>
      formRef.current
        ?.querySelector<HTMLElement>(`[name="${focusName}"]`)
        ?.focus(),
    );
    return () => cancelAnimationFrame(id);
  }, [focusName]);
  const moreOpen = showMore || extras.some((f) => errs[f.name]);
  const input = (f: Field) => (
    <FieldInput
      key={f.name}
      field={f}
      values={values}
      value={values[f.name]}
      error={errs[f.name]}
      onChange={(v) => set(f, v)}
      onBusy={(b) => setUploading((n) => n + (b ? 1 : -1))}
    />
  );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy("save");
    setError(null);
    try {
      await onSubmit(fromFormValues(fields, values));
      onClose();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (!onDelete) return;
    // Deletes that can be undone happen at once (the toast offers Undo); the rest ask first.
    if (
      !onDelete.undoable &&
      !(await confirmAlert({
        title: t("Delete this?"),
        text: t("It's gone for good; this can't be undone."),
        confirmButtonText: "Delete",
        confirmButtonColor: "error",
      }))
    )
      return;
    setBusy("delete");
    setError(null);
    try {
      await onDelete();
      onClose();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(null);
    }
  };

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      className="grid grid-cols-2 gap-x-3 gap-y-3"
    >
      {pairHalves(shown.filter((f) => !f.more)).map(input)}
      {extras.length > 0 && (
        <button
          type="button"
          aria-expanded={moreOpen}
          onClick={() => setShowMore((o) => !o)}
          className="tap col-span-2 flex items-center gap-1.5 justify-self-start py-1 text-sm font-bold text-forest"
        >
          <CaretDownIcon
            className={`h-4 w-4 transition-transform ${moreOpen ? "rotate-180" : ""}`}
            weight="bold"
          />
          {t(moreOpen ? "Fewer details" : "More details")}
        </button>
      )}
      {moreOpen && pairHalves(extras).map(input)}
      {footer && <div className="col-span-2">{footer(values)}</div>}
      {error !== null && (
        <p className="col-span-2 text-sm font-semibold text-terra">
          {errorText(error)}
        </p>
      )}
      <div className="col-span-2 mt-1 flex gap-2">
        {onDelete && (
          <ActionButton
            icon={TrashIcon}
            variant="danger"
            onClick={remove}
            loading={busy === "delete"}
            disabled={busy === "save"}
          >
            {t("Delete")}
          </ActionButton>
        )}
        <ActionButton
          size="lg"
          type="submit"
          loading={busy === "save"}
          loadingLabel={t("Saving…")}
          disabled={busy === "delete" || uploading > 0}
          className="flex-1"
        >
          {t(submitLabel)}
        </ActionButton>
      </div>
    </form>
  );
}

/**
 * Half-width fields only sit side by side in pairs; one left without a partner (its neighbour is
 * full width or hidden by `when`) takes the whole row instead of leaving a gap.
 */
function pairHalves(list: Field[]): Field[] {
  const out = list.map((f) => ({ ...f }));
  for (let i = 0; i < out.length; i++) {
    if (!out[i].half) continue;
    if (out[i + 1]?.half) {
      i++; // this one and the next form a pair
      continue;
    }
    out[i].half = false;
  }
  return out;
}

/** Native inputs go through FormInput; Haven's own pickers get the same frame via FormField. */
const INPUT_TYPE = {
  text: "text",
  textarea: "textarea",
  tags: "text",
  money: "money",
  number: "number",
  date: "date",
  datetime: "datetime",
  time: "time",
  select: "select",
  toggle: "switch",
} as const satisfies Partial<Record<NonNullable<Field["type"]>, FormInputType>>;

function FieldInput({
  field: f,
  values,
  value,
  error,
  onChange,
  onBusy,
}: {
  field: Field;
  values: Values;
  value: unknown;
  error?: string[];
  onChange: (v: unknown) => void;
  onBusy?: (busy: boolean) => void;
}) {
  const span = f.half ? "col-span-1" : "col-span-2";
  const str = value === null || value === undefined ? "" : String(value);
  const type = INPUT_TYPE[(f.type ?? "text") as keyof typeof INPUT_TYPE];

  if (type)
    return (
      <FormInput
        className={span}
        label={f.label}
        type={type}
        value={type === "switch" ? !!value : str}
        onChange={onChange}
        required={f.required}
        placeholder={f.placeholder}
        helpText={f.hint}
        error={error}
        min={f.min}
        max={f.max}
        name={f.name}
        suggestions={f.suggestions}
        options={
          typeof f.options === "function" ? f.options(values) : f.options
        }
      />
    );

  return (
    <FormField
      className={span}
      label={f.label}
      required={f.required}
      helpText={f.hint}
      error={error}
    >
      {f.type === "chips" ? (
        <Chips
          options={
            typeof f.options === "function" ? f.options(values) : f.options
          }
          value={str}
          required={f.required}
          onChange={onChange}
        />
      ) : f.type === "photo" ? (
        <PhotoInput
          value={str}
          onChange={onChange}
          kind={f.upload ?? "food"}
          round={f.upload === "avatars"}
          onBusy={onBusy}
        />
      ) : f.type === "rating" ? (
        <Stars
          value={Number(value) || 0}
          // Tapping the current rating again clears it.
          onChange={(n) => onChange(n === Number(value) ? "" : n)}
          size="lg"
        />
      ) : f.type === "color" ? (
        <div role="radiogroup" className="flex flex-wrap gap-3">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={str === c}
              aria-label={c}
              onClick={() => onChange(str === c ? "" : c)}
              className={`tap h-11 w-11 rounded-full border-4 ${str === c ? "border-ink/40" : "border-ivory"}`}
              style={{ background: c }}
            />
          ))}
        </div>
      ) : (
        <div role="radiogroup" className="grid grid-cols-8 gap-1.5">
          {(f.icons ?? DEFAULT_ICONS).map((slug) => (
            <button
              key={slug}
              type="button"
              role="radio"
              aria-checked={str === slug}
              aria-label={slug}
              onClick={() => onChange(str === slug ? "" : slug)}
              className={`tap grid aspect-square place-items-center rounded-xl border ${str === slug ? "border-forest bg-forest text-white" : "border-line bg-surf text-forest"}`}
            >
              <IconRenderer name={slug} size={18} />
            </button>
          ))}
        </div>
      )}
    </FormField>
  );
}

/** One choice from a short list, as tappable chips (no dropdown to open). */
function Chips({
  options = [],
  value,
  required,
  onChange,
}: {
  options?: Option[];
  value: string;
  required?: boolean;
  onChange: (v: unknown) => void;
}) {
  if (!options.length)
    return <p className="text-sm text-slate">{t("Nothing to choose yet.")}</p>;
  return (
    <div role="radiogroup" className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(on && !required ? "" : o.value)}
            className={`tap flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold ${on ? "border-forest bg-forest text-white" : "border-line bg-surf text-slate"}`}
          >
            {o.swatch && (
              <i
                aria-hidden="true"
                className="h-4 w-4 rounded-full border border-ink/15"
                style={{ background: o.swatch }}
              />
            )}
            {t(o.label)}
          </button>
        );
      })}
    </div>
  );
}

/** Shorthand for select options from rows with id + name. */
export const optionsOf = <T extends { id: string; name: string }>(
  rows: T[] | undefined,
): Option[] => (rows ?? []).map((r) => ({ value: r.id, label: r.name }));
