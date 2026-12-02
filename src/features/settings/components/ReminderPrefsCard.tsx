"use client";
import { t } from "@/shared/i18n";
import { useQueryClient } from "@tanstack/react-query";
import IconRenderer from "@/shared/components/IconRenderer";
import { QueryView } from "@/shared/ui/kit";
import {
  REMINDERS,
  useMeCrud,
  useSettings,
  type ReminderKind,
  type Settings,
} from "../api";

const KEY = ["settings", "prefs"];

/** Which reminder kinds appear in Home and the morning push digest, for this account (all devices). */
export function ReminderPrefsCard() {
  const settings = useSettings();
  const crud = useMeCrud();
  const qc = useQueryClient();
  /** Flip the switch at once; put it back if saving fails (the failure toast says why). */
  const set = async (kind: ReminderKind, on: boolean) => {
    const prev = qc.getQueryData<Settings>(KEY);
    if (prev)
      qc.setQueryData<Settings>(KEY, {
        ...prev,
        reminders: { ...prev.reminders, [kind]: on },
      });
    try {
      await crud.action(
        "PATCH",
        "/settings",
        { reminders: { [kind]: on } },
        null,
      );
    } catch (e) {
      if (prev) qc.setQueryData(KEY, prev);
      throw e;
    }
  };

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
                className="toggle toggle-success toggle-sm"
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
