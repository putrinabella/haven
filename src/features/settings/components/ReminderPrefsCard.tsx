"use client";
import IconRenderer from "@/shared/components/IconRenderer";
import { QueryView } from "@/shared/ui/kit";
import { REMINDERS, useMeCrud, useSettings, type ReminderKind } from "../api";

/** Which reminder kinds appear in Home and the morning push digest, for this account (all devices). */
export function ReminderPrefsCard() {
  const settings = useSettings();
  const crud = useMeCrud();
  const set = (kind: ReminderKind, on: boolean) =>
    crud.action("PATCH", "/settings", { reminders: { [kind]: on } }, null);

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
              <span className="flex-1 text-sm font-semibold">{label}</span>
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
