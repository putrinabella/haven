"use client";

import { PencilSimpleIcon, TrashIcon } from "@phosphor-icons/react";
import { t } from "@/shared/i18n";
import type { SelectableItem, ViewType } from "@/shared/types/selection";
import ActionButton from "./ActionButton";
import CardBox from "./CardBox";
import IconRenderer from "./IconRenderer";

/**
 * Editable list or grid of named items (accounts, categories ...). Categories are grouped under
 * their parent.
 */
export default function DataRender<T extends SelectableItem>({
  data,
  viewType,
  entity,
  onEdit,
  onDelete,
}: {
  data: T[];
  viewType: ViewType;
  entity: "categories" | string;
  onEdit?: (item: T) => void;
  onDelete?: (item: T) => void;
}) {
  const grid =
    viewType === "card"
      ? "grid grid-cols-2 gap-3 md:grid-cols-3"
      : "flex flex-col gap-2";
  const render = (item: T) => (
    <Item
      key={item.id}
      item={item}
      viewType={viewType}
      onEdit={onEdit}
      onDelete={onDelete}
    />
  );

  if (entity !== "categories")
    return <div className={grid}>{data.map(render)}</div>;

  return (
    <div className="flex flex-col gap-6">
      {data
        .filter((p) => !p.parentId)
        .map((parent) => (
          <section key={parent.id} className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[15px] font-extrabold">{parent.name}</h2>
              {onEdit && (
                <ActionButton
                  icon={PencilSimpleIcon}
                  variant="ghost"
                  size="sm"
                  tooltip={t("Edit")}
                  onClick={() => onEdit(parent)}
                />
              )}
            </div>
            <div className={grid}>
              {data.filter((c) => c.parentId === parent.id).map(render)}
            </div>
          </section>
        ))}
    </div>
  );
}

function Item<T extends SelectableItem>({
  item,
  viewType,
  onEdit,
  onDelete,
}: {
  item: T;
  viewType: ViewType;
  onEdit?: (item: T) => void;
  onDelete?: (item: T) => void;
}) {
  const card = viewType === "card";
  return (
    <CardBox
      padding="sm"
      className={
        card
          ? "flex h-full flex-col items-center gap-2 text-center"
          : "flex items-center gap-3"
      }
    >
      {item.iconSlug && (
        <span
          className={`grid flex-none place-items-center rounded-2xl text-white ${card ? "h-14 w-14" : "h-10 w-10"}`}
          style={{ background: item.color || "var(--color-forest)" }}
        >
          <IconRenderer name={item.iconSlug} size={card ? 26 : 20} />
        </span>
      )}
      <b className={`min-w-0 break-words text-sm ${card ? "" : "flex-1"}`}>
        {item.name}
      </b>
      <div className={`flex gap-1.5 ${card ? "mt-auto" : ""}`}>
        {onEdit && (
          <ActionButton
            icon={PencilSimpleIcon}
            variant="ghost"
            size="sm"
            tooltip={t("Edit")}
            onClick={() => onEdit(item)}
          />
        )}
        {onDelete && (
          <ActionButton
            icon={TrashIcon}
            variant="danger"
            size="sm"
            tooltip={t("Delete")}
            onClick={() => onDelete(item)}
          />
        )}
      </div>
    </CardBox>
  );
}
