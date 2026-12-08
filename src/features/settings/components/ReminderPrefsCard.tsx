"use client";
import { t } from "@/shared/i18n";
import IconRenderer from "@/shared/components/IconRenderer";
import { QueryView } from "@/shared/ui/kit";
import { REMINDERS } from "../constants/reminders";
import { usePreferencesAll } from "../preferences/hooks/usePreferencesAll";
import { usePreferencesForm } from "../preferences/hooks/usePreferencesForm";
import type { ReminderKind } from "../preferences/preferences.types";

/** Which reminder kinds appear in Home and the morning push digest, for this account (all devices). */
export function ReminderPrefsCard() {
  const settings = usePreferencesAll();
  const save = usePreferencesForm();
  /** Flips the switch at once; it flips back if saving fails (the failure toast says why). */
  const set = (kind: ReminderKind, on: boolean) =>
    save({ reminders: { [kind]: on } }, (prev) => ({
      ...prev,
      reminders: { ...prev.reminders, [kind]: on },
    }));

  return (
    <QueryView query={settings} rows={3}>
      {(s) => (
        <div className="hv-card divide-y divide-line">
          {REMINDERS.map(([kind, label, icon]) => (
            <label
              key={kind}
              className="flex cursor-pointer items-center gap-3 px-4 py-3"
            >
              <span className="grid h-8 w-8 flex-none place-items-center rounded-full bg-sage/50 text-forest">
                <IconRenderer name={icon} size={16} weight="regular" />
              </span>
              <span className="flex-1 text-sm font-semibold">{t(label)}</span>
              <input
                type="checkbox"
                className="toggle toggle-primary toggle-sm"
                checked={s.reminders[kind]}
                onChange={(e) => void set(kind, e.target.checked)}
              />
            </label>
          ))}
        </div>
      )}
    </QueryView>
  );
}
