"use client";
import { useState, type FormEvent, type ReactNode } from "react";
import { TrashIcon } from "@phosphor-icons/react";
import IconRenderer from "@/shared/components/IconRenderer";
import { Sheet } from "@/shared/layout/Sheet";
import { ApiError } from "@/shared/service/apiFetch";
import { moneyDisplay, moneyParse } from "@/shared/utils/money-input";
import { formatMoney } from "@/shared/utils/format";
import { Stars, btn } from "./kit";

/*
 * Schema-driven create/edit sheet. A screen describes its fields once; the sheet renders inputs, converts
 * values to what the API expects (money as decimal strings, dates as YYYY-MM-DD, timestamps as ISO) and shows
 * the API's field errors next to each input.
 */

export type Option = { value: string; label: string };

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
    | "toggle"
    | "icon"
    | "color"
    | "rating"
    | "tags";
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
};

export type Values = Record<string, unknown>;

const input =
  "w-full rounded-2xl border border-line bg-surf px-3.5 py-2.5 text-sm outline-none focus:border-forest";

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
  e instanceof ApiError
    ? e.status === 409
      ? e.message || "Sudah ada dengan nama itu."
      : e.status === 403
        ? "Kamu tidak punya akses untuk ini."
        : e.status === 422 || e.status === 400
          ? "Periksa lagi isian yang ditandai."
          : e.message || "Gagal menyimpan."
    : "Gagal menyimpan. Coba lagi.";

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
  onDelete?: () => Promise<unknown>;
  /** Extra content under the fields (preview, explanation). */
  footer?: (values: Values) => ReactNode;
}

export function FormSheet(props: FormSheetProps) {
  return (
    <Sheet open={props.open} onClose={props.onClose} title={props.title}>
      <FormBody {...props} />
    </Sheet>
  );
}

/** The form itself; mounted fresh each time the sheet opens (Sheet renders children only while open). */
function FormBody({
  onClose,
  fields,
  initial,
  submitLabel = "Simpan",
  onSubmit,
  onDelete,
  footer,
}: FormSheetProps) {
  const [values, setValues] = useState<Values>(() =>
    toFormValues(fields, initial as Values | undefined),
  );
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [confirm, setConfirm] = useState(false);
  const set = (name: string, v: unknown) =>
    setValues((s) => ({ ...s, [name]: v }));
  const errs = fieldErrorsOf(error);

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
    if (!confirm) return setConfirm(true);
    setBusy("delete");
    setError(null);
    try {
      await onDelete();
      onClose();
    } catch (err) {
      setError(err);
      setConfirm(false);
    } finally {
      setBusy(null);
    }
  };

  return (
    <form onSubmit={submit} className="grid grid-cols-2 gap-x-3 gap-y-3">
      {fields
        .filter((f) => !f.when || f.when(values))
        .map((f) => (
          <label
            key={f.name}
            className={`block ${f.half ? "col-span-1" : "col-span-2"}`}
          >
            {f.type !== "toggle" && (
              <span className="mb-1 block text-xs font-bold text-slate">
                {f.label}
                {f.required && <span className="text-terra"> *</span>}
              </span>
            )}
            <FieldInput
              field={f}
              values={values}
              value={values[f.name]}
              onChange={(v) => set(f.name, v)}
            />
            {f.type === "money" && values[f.name] !== "" && (
              <span className="mt-1 block text-[11px] text-slate">
                {formatMoney(String(values[f.name]))}
              </span>
            )}
            {f.hint && (
              <span className="mt-1 block text-[11px] text-slate">
                {f.hint}
              </span>
            )}
            {errs[f.name]?.map((m) => (
              <span
                key={m}
                className="mt-1 block text-[11px] font-semibold text-terra"
              >
                {m}
              </span>
            ))}
          </label>
        ))}
      {footer && <div className="col-span-2">{footer(values)}</div>}
      {error !== null && (
        <p className="col-span-2 text-sm font-semibold text-terra">
          {errorText(error)}
        </p>
      )}
      <div className="col-span-2 mt-1 flex gap-2">
        {onDelete && (
          <button
            type="button"
            onClick={remove}
            disabled={busy !== null}
            className={btn.danger}
          >
            <TrashIcon className="h-4 w-4" />
            {confirm ? "Yakin hapus?" : "Hapus"}
          </button>
        )}
        <button
          type="submit"
          disabled={busy !== null}
          className={`${btn.primary} flex-1 py-3`}
        >
          {busy === "save" ? "Menyimpan…" : submitLabel}
        </button>
      </div>
    </form>
  );
}

function FieldInput({
  field: f,
  values,
  value,
  onChange,
}: {
  field: Field;
  values: Values;
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  const str = value === null || value === undefined ? "" : String(value);
  switch (f.type) {
    case "textarea":
      return (
        <textarea
          required={f.required}
          value={str}
          rows={4}
          placeholder={f.placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={input}
        />
      );
    case "select":
      return (
        <select
          required={f.required}
          value={str}
          onChange={(e) => onChange(e.target.value)}
          className={input}
        >
          {!f.required && <option value="">—</option>}
          {f.required && !str && (
            <option value="" disabled>
              Pilih…
            </option>
          )}
          {(typeof f.options === "function"
            ? f.options(values)
            : (f.options ?? [])
          ).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
    case "toggle":
      return (
        <span className="flex items-center gap-3 rounded-2xl border border-line bg-surf px-3.5 py-2.5">
          <span className="flex-1 text-sm font-semibold">{f.label}</span>
          <input
            type="checkbox"
            className="toggle toggle-success toggle-sm"
            checked={!!value}
            onChange={(e) => onChange(e.target.checked)}
          />
        </span>
      );
    case "rating":
      return <Stars value={Number(value) || 0} onChange={onChange} size="lg" />;
    case "color":
      return (
        <span className="flex flex-wrap gap-2">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={c}
              onClick={() => onChange(str === c ? "" : c)}
              className={`tap h-8 w-8 rounded-full border-4 ${str === c ? "border-ink/40" : "border-ivory"}`}
              style={{ background: c }}
            />
          ))}
        </span>
      );
    case "icon":
      return (
        <span className="grid grid-cols-8 gap-1.5">
          {(f.icons ?? DEFAULT_ICONS).map((slug) => (
            <button
              key={slug}
              type="button"
              aria-label={slug}
              onClick={() => onChange(str === slug ? "" : slug)}
              className={`tap grid aspect-square place-items-center rounded-xl border ${str === slug ? "border-forest bg-forest text-white" : "border-line bg-surf text-forest"}`}
            >
              <IconRenderer name={slug} size={18} />
            </button>
          ))}
        </span>
      );
    default:
      return (
        <input
          required={f.required}
          value={f.type === "money" ? moneyDisplay(str) : str}
          placeholder={f.placeholder}
          min={f.min}
          max={f.max}
          type={
            {
              number: "number",
              date: "date",
              datetime: "datetime-local",
              time: "time",
            }[f.type as string] ?? "text"
          }
          inputMode={f.type === "money" ? "numeric" : undefined}
          onChange={(e) =>
            onChange(
              f.type === "money" ? moneyParse(e.target.value) : e.target.value,
            )
          }
          className={input}
        />
      );
  }
}

/** Shorthand for select options from rows with id + name. */
export const optionsOf = <T extends { id: string; name: string }>(
  rows: T[] | undefined,
): Option[] => (rows ?? []).map((r) => ({ value: r.id, label: r.name }));
