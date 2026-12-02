"use client";
import { t } from "@/shared/i18n";
import { PlantIcon } from "@phosphor-icons/react";
import { SUB_TABS } from "./nav";
import { SubTabs, useSubTab } from "./SubTabs";

/** Placeholder for screens whose UI is not built yet: the tabs work, the content says what comes next. */
export function ComingSoon({
  section,
  note,
}: {
  section: string;
  note: string;
}) {
  const [tab] = useSubTab(section);
  const label = SUB_TABS[section]?.find(([v]) => v === tab)?.[1];
  return (
    <div className="fade-in">
      <SubTabs section={section} />
      <div className="hv-card mt-2 flex flex-col items-center px-6 py-10 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-[20px] bg-sage/50 text-forest">
          <PlantIcon className="h-7 w-7" />
        </span>
        <h2 className="mt-3 text-lg font-extrabold">
          {t(label ?? "Coming soon")}
        </h2>
        <p className="mt-1 max-w-sm text-sm text-slate">{note}</p>
      </div>
    </div>
  );
}
