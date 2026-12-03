"use client";
import { t } from "@/shared/i18n";
import { parseAsString, useQueryState } from "nuqs";
import {
  ArrowRightIcon,
  PackageIcon,
  StorefrontIcon,
} from "@phosphor-icons/react";
import { useEditor } from "@/shared/hooks/use-editor";
import { useToday } from "@/shared/hooks/use-today";
import { SubTabs, useSubTab } from "@/shared/layout/SubTabs";
import { ActionMenu } from "@/shared/ui/ActionMenu";
import { TabBoundary } from "@/shared/ui/TabBoundary";
import { FormSheet, optionsOf } from "@/shared/ui/form";
import { AddBar, Bar, Chip, IconTile, QueryView, tone } from "@/shared/ui/kit";
import { formatDay, formatMoney } from "@/shared/utils/format";
import { useCategoriesAll } from "../categories/hooks/useCategoriesAll";
import type { BeautyCategory } from "../categories/categories.types";
import { CATEGORIES, PRIORITY, STORE_KINDS } from "../constants/options";
import { productFields, storeFields, wishFields } from "../constants/fields";
import { useProductsAll } from "../products/hooks/useProductsAll";
import { useProductsDelete } from "../products/hooks/useProductsDelete";
import { useProductsForm } from "../products/hooks/useProductsForm";
import { useProductsOpenBackup } from "../products/hooks/useProductsOpenBackup";
import { useProductsRestock } from "../products/hooks/useProductsRestock";
import type { Product } from "../products/products.types";
import { useStoresAll } from "../stores/hooks/useStoresAll";
import { useStoresDelete } from "../stores/hooks/useStoresDelete";
import { useStoresForm } from "../stores/hooks/useStoresForm";
import type { Store } from "../stores/stores.types";
import { useUnitsAll } from "../units/hooks/useUnitsAll";
import { useUnitsFinish } from "../units/hooks/useUnitsFinish";
import { useWishlistAll } from "../wishlist/hooks/useWishlistAll";
import { useWishlistDelete } from "../wishlist/hooks/useWishlistDelete";
import { useWishlistForm } from "../wishlist/hooks/useWishlistForm";
import { useWishlistPurchase } from "../wishlist/hooks/useWishlistPurchase";
import type { WishItem } from "../wishlist/wishlist.types";
import ActionButton from "@/shared/components/ActionButton";

export function BeautyScreen() {
  const [tab] = useSubTab("/beauty");
  return (
    <div className="fade-in">
      <SubTabs section="/beauty" />
      <TabBoundary key={tab}>
        {tab === "stock" && <StockTab />}
        {tab === "cats" && <CategoriesTab />}
        {tab === "stores" && <StoresTab />}
        {tab === "wish" && <WishlistTab />}
      </TabBoundary>
    </div>
  );
}

const useCategoryFilter = () =>
  useQueryState("cat", parseAsString.withDefault(""));

const daysUntil = (today: string, day: string) =>
  Math.round(
    (new Date(`${day}T00:00:00`).getTime() -
      new Date(`${today}T00:00:00`).getTime()) /
      864e5,
  );

/* ---------- Stock ---------- */

function StockTab() {
  const { today } = useToday();
  const products = useProductsAll();
  const opened = useUnitsAll("opened");
  const stores = useStoresAll();
  const form = useProductsForm();
  const remove = useProductsDelete();
  const restockProduct = useProductsRestock();
  const openBackupOf = useProductsOpenBackup();
  const finishUnit = useUnitsFinish();
  const ed = useEditor<Product>();
  const [cat, setCat] = useCategoryFilter();
  const storeOptions = optionsOf(stores.data);

  const present = [
    ...new Set(products.data?.items.map((p) => p.category) ?? []),
  ];

  return (
    <>
      <AddBar label="Add a product" onClick={() => ed.create()} />
      {present.length > 1 && (
        <div className="hs mb-2 flex gap-2 pb-2">
          {[
            ["", "All"] as const,
            ...present.map((c) => [c, CATEGORIES[c][0]] as const),
          ].map(([v, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => setCat(v || null)}
              className={`tap flex-none rounded-full border px-3.5 py-1.5 text-xs font-bold ${cat === v ? "border-forest bg-forest text-white" : "border-line bg-surf text-slate"}`}
            >
              {t(label)}
            </button>
          ))}
        </div>
      )}
      <QueryView
        query={products}
        isEmpty={(d) => !d.items.some((p) => !cat || p.category === cat)}
        empty={
          cat
            ? "No products in this category yet."
            : "No products yet. Log the skincare and makeup you use."
        }
      >
        {(d) => (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {d.items
              .filter((p) => !cat || p.category === cat)
              .sort((a, b) => Number(b.isLowStock) - Number(a.isLowStock))
              .map((p) => {
                const unit = opened.data?.find((u) => u.productId === p.id);
                const pao = unit?.paoExpiresOn;
                const left = pao ? daysUntil(today, pao) : null;
                const total = unit?.paoMonths ? unit.paoMonths * 30 : null;
                const pct =
                  left !== null && total
                    ? Math.max(0, Math.min(100, (left / total) * 100))
                    : 100;
                const status = p.isLowStock
                  ? (["Low Stock", tone.bad] as const)
                  : p.openedCount
                    ? (["In Use", tone.ok] as const)
                    : (["Unopened Backup", tone.warn] as const);
                return (
                  <div key={p.id} className="hv-card p-4">
                    <button
                      type="button"
                      onClick={() => ed.edit(p)}
                      className="tap flex w-full items-start justify-between gap-2 text-left"
                    >
                      <span className="min-w-0">
                        <b className="block truncate text-sm">{p.name}</b>
                        <span className="text-xs text-slate">
                          {p.brand} · {t(CATEGORIES[p.category][0])}
                        </span>
                      </span>
                      <Chip className={status[1]}>{t(status[0])}</Chip>
                    </button>
                    {unit && (
                      <>
                        <Bar
                          className="mt-3"
                          pct={pct}
                          color={
                            left !== null && left < 30
                              ? "var(--color-terra)"
                              : undefined
                          }
                        />
                        <p className="mt-1.5 text-xs text-slate">
                          {pao
                            ? left! < 0
                              ? t("Past its use-by since {date}", {
                                  date: formatDay(pao),
                                })
                              : t("Opened {opened} · good until {until}", {
                                  opened: formatDay(unit.openedDate!),
                                  until: formatDay(pao),
                                })
                            : t("Opened {date}", {
                                date: unit.openedDate
                                  ? formatDay(unit.openedDate)
                                  : "",
                              })}
                        </p>
                      </>
                    )}
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate">
                        {p.openedCount + p.backupCount > 0 ? (
                          <>
                            {t(
                              p.backupCount === 1
                                ? "{n} in use · {m} backup"
                                : "{n} in use · {m} backups",
                              {
                                n: p.openedCount,
                                m: p.backupCount,
                              },
                            )}
                          </>
                        ) : (
                          t("Used up")
                        )}
                      </span>
                      <span className="flex flex-none items-center gap-1.5">
                        {(() => {
                          // One button for what this product most likely needs; the rest in "⋯".
                          const restock = {
                            label: "Restock",
                            onClick: () =>
                              restockProduct({ product: p, today }),
                          };
                          const usedUp = unit && {
                            label: "Used up",
                            onClick: () => finishUnit(unit.id),
                          };
                          const openBackup = p.backupCount > 0 && {
                            label: "Open a backup",
                            onClick: () => openBackupOf({ id: p.id, today }),
                          };
                          const main = p.isLowStock
                            ? restock
                            : !unit && openBackup
                              ? openBackup
                              : usedUp || restock;
                          const rest = [usedUp, openBackup, restock].filter(
                            (a): a is NonNullable<typeof a> & object =>
                              !!a && a !== main,
                          );
                          return (
                            <>
                              <ActionMenu actions={rest} />
                              <ActionButton
                                variant="soft"
                                size="sm"
                                icon={
                                  main === restock ? PackageIcon : undefined
                                }
                                onClick={main.onClick}
                                className="h-9"
                              >
                                {t(main.label)}
                              </ActionButton>
                            </>
                          );
                        })()}
                      </span>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Edit product" : "New product"}
        fields={productFields(storeOptions)}
        initial={
          ed.item ?? {
            category: (cat as BeautyCategory) || "moisturizer",
            minStock: 1,
          }
        }
        onSubmit={(v) => {
          const body = {
            ...v,
            minStock: Number(v.minStock ?? 1),
            defaultPaoMonths:
              v.defaultPaoMonths === null ? null : Number(v.defaultPaoMonths),
          };
          return form.save(ed.item?.id, body);
        }}
        onDelete={ed.item ? remove(ed.item.id) : undefined}
      />
    </>
  );
}

/* ---------- Categories ---------- */

function CategoriesTab() {
  const cats = useCategoriesAll();
  const [, setTab] = useSubTab("/beauty");
  const [, setCat] = useCategoryFilter();
  return (
    <QueryView query={cats}>
      {(rows) => (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {rows.map((c) => (
            <button
              key={c.category}
              type="button"
              onClick={() => {
                void setCat(c.category);
                void setTab("stock");
              }}
              className={`tap hv-card flex flex-col p-4 text-left ${c.count ? "" : "opacity-60"}`}
            >
              <IconTile slug={CATEGORIES[c.category][1]} />
              <b className="mt-3 block text-sm">
                {t(CATEGORIES[c.category][0])}
              </b>
              <span className="text-xs text-slate">
                {t("{n} products", { n: c.count })}
                {c.lowStock > 0 && (
                  <span className="font-bold text-terra">
                    {" "}
                    · {t("{n} running low", { n: c.lowStock })}
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
      )}
    </QueryView>
  );
}

/* ---------- Stores ---------- */

function StoresTab() {
  const stores = useStoresAll();
  const form = useStoresForm();
  const remove = useStoresDelete();
  const ed = useEditor<Store>();
  const kindLabel = (k: string) =>
    STORE_KINDS.find((x) => x.value === k)?.label ?? k;
  return (
    <>
      <AddBar label="Add a store" onClick={() => ed.create()} />
      <QueryView
        query={stores}
        empty="No stores yet. Save your usual stores to restock easily."
      >
        {(rows) => (
          <div className="grid gap-3 md:grid-cols-2">
            {rows.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => ed.edit(s)}
                className="tap hv-card flex gap-3 p-4 text-left"
              >
                <span className="grid h-11 w-11 flex-none place-items-center rounded-2xl bg-sage/50 text-forest">
                  <StorefrontIcon className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <b className="block text-sm">{s.name}</b>
                  <span className="text-xs text-slate">
                    {t(kindLabel(s.kind))}
                    {s.platform && ` · ${s.platform}`}
                  </span>
                  {s.note && (
                    <span className="mt-1 block text-xs text-slate">
                      {s.note}
                    </span>
                  )}
                  <span className="mt-2 flex flex-wrap gap-1">
                    <Chip>{t("{n} products", { n: s.productCount })}</Chip>
                    {s.wishlistCount > 0 && (
                      <Chip className={tone.outline}>
                        {s.wishlistCount} wishlist
                      </Chip>
                    )}
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Edit store" : "New store"}
        fields={storeFields}
        initial={ed.item ?? { kind: "marketplace" }}
        onSubmit={ed.item ? form.update(ed.item.id) : form.create}
        onDelete={ed.item ? remove(ed.item.id) : undefined}
      />
    </>
  );
}

/* ---------- Wishlist ---------- */

function WishlistTab() {
  const wish = useWishlistAll();
  const stores = useStoresAll();
  const form = useWishlistForm();
  const remove = useWishlistDelete();
  const purchase = useWishlistPurchase();
  const ed = useEditor<WishItem>();
  const storeName = (id: string | null) =>
    stores.data?.find((s) => s.id === id)?.name;
  return (
    <>
      <AddBar label="Add to the wishlist" onClick={() => ed.create()} />
      <QueryView
        query={wish}
        empty="The wishlist is empty. Add products you want."
      >
        {(rows) => (
          <div className="grid gap-3 md:grid-cols-2">
            {rows.map((w) => (
              <div key={w.id} className="hv-card flex gap-3 p-3">
                <span className="grid h-24 w-24 flex-none place-items-center rounded-2xl bg-blush/70">
                  <IconTile
                    slug={CATEGORIES[w.category][1]}
                    bg="transparent"
                    fg="var(--color-terra)"
                    size="lg"
                  />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <button
                    type="button"
                    onClick={() => ed.edit(w)}
                    className="tap text-left"
                  >
                    <b className="block truncate text-sm">{w.name}</b>
                    <span className="block truncate text-xs text-slate">
                      {w.brand}
                      {storeName(w.storeId) && ` · ${storeName(w.storeId)}`}
                    </span>
                  </button>
                  <span className="mt-1.5">
                    <Chip className={PRIORITY[w.priority][1]}>
                      {t(PRIORITY[w.priority][0])}
                    </Chip>
                  </span>
                  <span className="mt-auto flex items-center justify-between pt-2">
                    <b className="text-sm">
                      {w.estimatedPrice ? formatMoney(w.estimatedPrice) : ""}
                    </b>
                    <button
                      type="button"
                      onClick={() => purchase(w.id)}
                      className="tap inline-flex items-center gap-1 rounded-full bg-forest px-3 py-2 text-xs font-bold text-white"
                    >
                      {t("Bought")} <ArrowRightIcon className="h-3 w-3" />
                    </button>
                  </span>
                </span>
              </div>
            ))}
          </div>
        )}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Edit wishlist item" : "New wishlist item"}
        fields={wishFields(optionsOf(stores.data))}
        initial={ed.item ?? { category: "serum", priority: "want" }}
        onSubmit={ed.item ? form.update(ed.item.id) : form.create}
        onDelete={ed.item ? remove(ed.item.id) : undefined}
      />
    </>
  );
}
