"use client";

import { t } from "@/shared/i18n";
import type { SelectableItem, ViewType } from "@/shared/types/selection";
import { formatMoney } from "@/shared/utils/format";
import IconRenderer from "./IconRenderer";

/**
 * Pick one item (an account, a category ...) from tappable tiles. Categories show their parents as
 * tabs and the chosen parent's children below.
 */
export default function SelectionItem<T extends SelectableItem>({
  data,
  viewType,
  entity,
  selectedId,
  onSelect,
  expandedParentId,
  onToggleParent,
}: {
  data: T[];
  viewType: ViewType;
  entity: "accounts" | "categories" | string;
  selectedId?: string;
  onSelect?: (item: T) => void;
  expandedParentId?: string | null;
  onToggleParent?: (parentId: string) => void;
}) {
  const grid =
    viewType === "card"
      ? "grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5"
      : "flex flex-col gap-2";
  const tiles = (items: T[]) =>
    items.map((item) => (
      <Tile
        key={item.id}
        item={item}
        card={viewType === "card"}
        showBalance={entity === "accounts"}
        selected={item.id === selectedId}
        onSelect={() => onSelect?.(item)}
      />
    ));

  if (entity !== "categories")
    return (
      <div role="listbox" className={grid}>
        {tiles(data)}
      </div>
    );

  const parents = data.filter((i) => !i.parentId);
  const activeId = expandedParentId ?? parents[0]?.id;
  const children = data.filter((i) => i.parentId === activeId);

  return (
    <div className="flex flex-col gap-3">
      <div role="tablist" className="hs flex gap-2">
        {parents.map((p) => {
          const on = p.id === activeId;
          return (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => onToggleParent?.(p.id)}
              className={`tap flex flex-none items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold ${on ? "border-forest bg-forest text-white" : "border-line bg-surf text-slate"}`}
            >
              {p.color && (
                <i
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: p.color }}
                />
              )}
              {p.name}
            </button>
          );
        })}
      </div>
      {children.length ? (
        <div role="listbox" key={activeId} className={`fade-in ${grid}`}>
          {tiles(children)}
        </div>
      ) : (
        <p className="py-6 text-center text-sm text-slate">
          {t("No categories here yet.")}
        </p>
      )}
    </div>
  );
}

function Tile({
  item,
  card,
  showBalance,
  selected,
  onSelect,
}: {
  item: SelectableItem;
  card: boolean;
  showBalance: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      onClick={onSelect}
      className={`tap flex items-center gap-2.5 rounded-2xl border p-2.5 text-left ${card ? "flex-col text-center" : ""} ${selected ? "border-forest bg-mint" : "border-line bg-surf"}`}
    >
      <span
        className="grid h-9 w-9 flex-none place-items-center rounded-xl text-white"
        style={{ background: item.color || "var(--color-forest)" }}
      >
        <IconRenderer name={item.iconSlug || "circle"} size={16} />
      </span>
      <span className="min-w-0">
        <b className="block truncate text-xs">{item.name}</b>
        {showBalance && (
          <span className="block truncate text-xs font-semibold text-forest">
            {formatMoney(String(item.currentBalance ?? 0))}
          </span>
        )}
      </span>
    </button>
  );
}
