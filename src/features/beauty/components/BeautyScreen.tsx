"use client";
import { t } from "@/shared/i18n";
import { parseAsString, useQueryState } from "nuqs";
import {
  ArrowRightIcon,
  ArrowSquareOutIcon,
  BarcodeIcon,
  PackageIcon,
  PencilSimpleIcon,
  XIcon,
} from "@phosphor-icons/react";
import { useState } from "react";
import { useEditor } from "@/shared/hooks/use-editor";
import { useToday } from "@/shared/hooks/use-today";
import { useToast } from "@/shared/layout/Toast";
import { SubTabs, useSubTab } from "@/shared/layout/SubTabs";
import { ActionMenu } from "@/shared/ui/ActionMenu";
import { TabBoundary } from "@/shared/ui/TabBoundary";
import { FormSheet, type Field } from "@/shared/ui/form";
import { AddBar, Bar, Chip, IconTile, QueryView, tone } from "@/shared/ui/kit";
import { formatDay, formatMoney } from "@/shared/utils/format";
import { nextBottleHint, type NextBottleHint } from "../beauty-core";
import {
  useCategoriesAll,
  useCategoryInfo,
} from "../categories/hooks/useCategoriesAll";
import { useCategoriesDelete } from "../categories/hooks/useCategoriesDelete";
import { useCategoriesForm } from "../categories/hooks/useCategoriesForm";
import type { CategoryCount } from "../categories/categories.types";
import { CATEGORY_ICONS, PRIORITY } from "../constants/options";
import {
  brandFields,
  productBody,
  productFields,
  wishFields,
} from "../constants/fields";
import { useBrandsAll } from "../brands/hooks/useBrandsAll";
import { useBrandsDelete } from "../brands/hooks/useBrandsDelete";
import { useBrandsForm } from "../brands/hooks/useBrandsForm";
import type { Brand } from "../brands/brands.types";
import { AddToShelf, type ShelfFlow } from "./AddToShelf";
import { useBeautySpend } from "../products/hooks/useBeautySpend";
import { useProductsAll } from "../products/hooks/useProductsAll";
import { useProductsBuyList } from "../products/hooks/useProductsBuyList";
import { useProductsDelete } from "../products/hooks/useProductsDelete";
import { useProductsForm } from "../products/hooks/useProductsForm";
import { useProductsOpenBackup } from "../products/hooks/useProductsOpenBackup";
import type { Product } from "../products/products.types";
import { useUnitsAll } from "../units/hooks/useUnitsAll";
import type { Unit } from "../units/units.types";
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
        {tab === "brands" && <BrandsTab />}
        {tab === "wish" && <WishlistTab />}
      </TabBoundary>
    </div>
  );
}

const useCategoryFilter = () =>
  useQueryState("cat", parseAsString.withDefault(""));
/** Set from the Brands tab: the shelf shows that brand only. */
const useBrandFilter = () =>
  useQueryState("brand", parseAsString.withDefault(""));

/** "Shop" link to a brand's store, opened outside the app. */
function ShopLink({
  url,
  className = "",
}: {
  url: string;
  className?: string;
}) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      className={`tap hit inline-flex items-center gap-1 rounded-full border border-line bg-surf px-2.5 py-1 text-xs font-bold text-forest ${className}`}
    >
      {t("Shop")} <ArrowSquareOutIcon className="h-3.5 w-3.5" />
    </a>
  );
}

const daysUntil = (today: string, day: string) =>
  Math.round(
    (new Date(`${day}T00:00:00`).getTime() -
      new Date(`${today}T00:00:00`).getTime()) /
      864e5,
  );

/** The "which bottle next" line under a product, or nothing. */
function HintLine({ hint }: { hint: NextBottleHint }) {
  if (!hint) return null;
  const [text, urgent] =
    hint.kind === "expired"
      ? [
          t(
            hint.count === 1
              ? "1 backup is past its expiry date"
              : "{n} backups are past their expiry date",
            { n: hint.count },
          ),
          true,
        ]
      : hint.kind === "openNext"
        ? [
            hint.date
              ? t("Nearly done: open the backup that expires {date} next", {
                  date: formatDay(hint.date),
                })
              : t("Nearly done: a backup is ready"),
            true,
          ]
        : [
            t(
              hint.soon
                ? "Use first: a backup expires {date}"
                : "Next backup expires {date}",
              { date: formatDay(hint.date) },
            ),
            hint.soon,
          ];
  return (
    <p
      className={`mt-1.5 text-xs font-semibold ${urgent ? "text-terra" : "text-slate"}`}
    >
      {text}
    </p>
  );
}

/* ---------- Stock ---------- */

function StockTab() {
  const { today } = useToday();
  const products = useProductsAll();
  const opened = useUnitsAll("opened");
  const backups = useUnitsAll("backup");
  const spend = useBeautySpend();
  const buyList = useProductsBuyList();
  const brands = useBrandsAll();
  const form = useProductsForm();
  const remove = useProductsDelete();
  const openBackupOf = useProductsOpenBackup();
  const finishUnit = useUnitsFinish();
  const ed = useEditor<Product>();
  const [flow, setFlow] = useState<ShelfFlow>(null);
  const [cat, setCat] = useCategoryFilter();
  const [brandId, setBrandId] = useBrandFilter();
  const items = products.data?.items ?? [];
  const brandNames = (brands.data ?? []).map((b) => b.name);
  const brandFilter = brands.data?.find((b) => b.id === brandId);
  const cats = useCategoryInfo();

  const present = [...new Set(items.map((p) => p.category))];
  const shown = items.filter(
    (p) => (!cat || p.category === cat) && (!brandId || p.brandId === brandId),
  );
  // Grouped by brand (A-Z); inside a brand, what needs restocking first.
  const groups = [...new Set(shown.map((p) => p.brandId))]
    .map((id) => shown.filter((p) => p.brandId === id))
    .sort((a, b) => a[0].brand.localeCompare(b[0].brand))
    .map((g) =>
      g.sort(
        (a, b) =>
          Number(b.isLowStock) - Number(a.isLowStock) ||
          a.name.localeCompare(b.name),
      ),
    );

  return (
    <>
      <AddBar
        label="Add to the shelf"
        onClick={() => setFlow({ mode: "choose" })}
      >
        <ActionButton
          variant="soft"
          size="lg"
          icon={BarcodeIcon}
          onClick={() => setFlow({ mode: "scan" })}
          aria-label={t("Scan barcode")}
        >
          {t("Scan")}
        </ActionButton>
      </AddBar>
      {brandFilter && (
        <button
          type="button"
          onClick={() => setBrandId(null)}
          aria-label={t("Show all brands")}
          className="tap mb-2 inline-flex items-center gap-1.5 rounded-full bg-forest px-3.5 py-1.5 text-xs font-bold text-white"
        >
          {brandFilter.name} <XIcon className="h-3.5 w-3.5" weight="bold" />
        </button>
      )}
      {present.length > 1 && (
        <div className="hs mb-2 flex gap-2 pb-2">
          {[
            ["", "All"] as const,
            ...present.map((c) => [c, cats.name(c)] as const),
          ].map(([v, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => setCat(v || null)}
              className={`tap flex-none rounded-full border px-3.5 py-1.5 text-xs font-bold ${cat === v ? "border-forest bg-forest text-white" : "border-line bg-surf text-slate"}`}
            >
              {v ? label : t(label)}
            </button>
          ))}
        </div>
      )}
      <QueryView
        query={products}
        isEmpty={() => !shown.length}
        empty={
          cat || brandId
            ? "Nothing here with these filters."
            : "No products yet. Scan a barcode or add the skincare and makeup you use."
        }
      >
        {() => (
          <div className="grid gap-5">
            {groups.map((g) => (
              <section key={g[0].brandId}>
                <h3 className="mb-2 flex items-center justify-between gap-2 px-1">
                  <span className="min-w-0 truncate text-sm font-extrabold">
                    {g[0].brand}
                    <span className="ml-1.5 text-xs font-bold text-slate">
                      {g.length}
                    </span>
                  </span>
                  {g[0].brandStoreUrl && <ShopLink url={g[0].brandStoreUrl} />}
                </h3>
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {g.map((p) => (
                    <ProductCard
                      key={p.id}
                      p={p}
                      today={today}
                      opened={opened.data}
                      backups={(backups.data ?? []).filter(
                        (u) => u.productId === p.id,
                      )}
                      perMonth={
                        spend.data?.costPerMonth.find(
                          (c) => c.productId === p.id,
                        )?.perMonth
                      }
                      onBuyList={(id) => void buyList(id)}
                      onEdit={ed.edit}
                      onRestock={(product) =>
                        setFlow({ mode: "stock", product })
                      }
                      openBackupOf={openBackupOf}
                      finishUnit={finishUnit}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </QueryView>
      <AddToShelf
        flow={flow}
        setFlow={setFlow}
        products={items}
        brands={brandNames}
      />
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title="Edit product"
        fields={productFields(brandNames, cats.options)}
        initial={ed.item ?? {}}
        onSubmit={(v) => form.save(ed.item?.id, productBody(v))}
        onDelete={ed.item ? remove(ed.item.id) : undefined}
      />
    </>
  );
}

function ProductCard({
  p,
  today,
  opened,
  backups,
  perMonth,
  onBuyList,
  onEdit,
  onRestock,
  openBackupOf,
  finishUnit,
}: {
  p: Product;
  today: string;
  opened: Unit[] | undefined;
  /** This product's unopened units. */
  backups: Unit[];
  /** Cost per month of use, from used-up bottles. */
  perMonth: number | undefined;
  onBuyList: (productId: string) => void;
  onEdit: (p: Product) => void;
  onRestock: (p: Product) => void;
  openBackupOf: ReturnType<typeof useProductsOpenBackup>;
  finishUnit: ReturnType<typeof useUnitsFinish>;
}) {
  const toast = useToast();
  const { name: categoryName } = useCategoryInfo();
  const unit = opened?.find((u) => u.productId === p.id);
  const pao = unit?.paoExpiresOn;
  const hint = nextBottleHint(today, backups, pao ?? null);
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
        onClick={() => onEdit(p)}
        className="tap flex w-full items-start justify-between gap-2 text-left"
      >
        <span className="min-w-0">
          <b className="block truncate text-sm">{p.name}</b>
          <span className="text-xs text-slate">
            {p.brand} · {categoryName(p.category)}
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
              left !== null && left < 30 ? "var(--color-terra)" : undefined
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
                  date: unit.openedDate ? formatDay(unit.openedDate) : "",
                })}
          </p>
        </>
      )}
      <HintLine hint={hint} />
      {perMonth !== undefined && (
        <p className="mt-1 text-xs text-slate">
          {t("About {amount} per month of use", {
            amount: formatMoney(perMonth),
          })}
        </p>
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
              onClick: () => onRestock(p),
            };
            const usedUp = unit && {
              label: "Used up",
              onClick: () =>
                void finishUnit(unit.id).then(() => {
                  // The last one: offer to buy it again (the toast replaces "Marked as used up").
                  if (p.openedCount + p.backupCount <= 1)
                    toast("Used up. None left on the shelf.", {
                      label: "Add to buy list",
                      onClick: () => onBuyList(p.id),
                    });
                }),
            };
            const toBuy = {
              label: "Add to buy list",
              onClick: () => onBuyList(p.id),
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
            const rest = [usedUp, openBackup, restock, toBuy].filter(
              (a): a is NonNullable<typeof a> & object => !!a && a !== main,
            );
            return (
              <>
                <ActionMenu actions={rest} />
                <ActionButton
                  variant="soft"
                  size="sm"
                  icon={main === restock ? PackageIcon : undefined}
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
}

/* ---------- Categories ---------- */

/** Beauty spending: this month, the last six months, and what each product costs to keep using. */
function SpendCard() {
  const { data } = useBeautySpend();
  if (!data || (!Number(data.total) && !data.costPerMonth.length)) return null;
  const top = data.costPerMonth.slice(0, 5);
  return (
    <section className="hv-card mb-4 p-4">
      <div className="flex items-end justify-between gap-3">
        <span>
          <span className="block text-xs font-bold text-slate">
            {t("Spent this month")}
          </span>
          <b className="text-xl text-forest">{formatMoney(data.thisMonth)}</b>
        </span>
        <span className="text-right">
          <span className="block text-xs font-bold text-slate">
            {t("Last 6 months")}
          </span>
          <b className="text-sm">{formatMoney(data.total)}</b>
        </span>
      </div>
      {top.length > 0 && (
        <>
          <h3 className="mt-4 mb-1.5 text-xs font-bold text-slate">
            {t("Cost per month of use")}
          </h3>
          <ul className="grid gap-1.5">
            {top.map((c) => (
              <li
                key={c.productId}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <span className="min-w-0 truncate">
                  {c.name} <span className="text-xs text-slate">{c.brand}</span>
                </span>
                <b className="flex-none">
                  {t("{amount}/mo", { amount: formatMoney(c.perMonth) })}
                </b>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-slate">
            {t(
              "From used-up bottles with a price: what each costs per month you use it.",
            )}
          </p>
        </>
      )}
    </section>
  );
}

const categoryFields: Field[] = [
  {
    name: "name",
    label: "Name",
    required: true,
    autoFocus: true,
    hint: "Deleting it later moves its products to Other.",
  },
  { name: "iconSlug", label: "Icon", type: "icon", icons: CATEGORY_ICONS },
];

function CategoriesTab() {
  const cats = useCategoriesAll();
  const info = useCategoryInfo();
  const form = useCategoriesForm();
  const remove = useCategoriesDelete();
  const ed = useEditor<CategoryCount>();
  const [, setTab] = useSubTab("/beauty");
  const [, setCat] = useCategoryFilter();
  return (
    <>
      <SpendCard />
      <AddBar label="Add a category" onClick={() => ed.create()} />
      <QueryView query={cats}>
        {(rows) => (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {rows.map((c) => (
              <div
                key={c.category}
                className={`hv-card relative ${c.count ? "" : "opacity-70"}`}
              >
                <button
                  type="button"
                  onClick={() => {
                    void setCat(c.category);
                    void setTab("stock");
                  }}
                  className="tap flex h-full w-full flex-col p-4 text-left"
                >
                  <IconTile slug={info.icon(c.category)} />
                  <b className="mt-3 block truncate pr-6 text-sm">
                    {info.name(c.category)}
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
                {c.id && (
                  <button
                    type="button"
                    onClick={() => ed.edit(c)}
                    aria-label={t("Edit {name}", { name: c.name ?? "" })}
                    className="tap hit absolute top-2 right-2 grid h-9 w-9 place-items-center rounded-full text-slate hover:text-ink"
                  >
                    <PencilSimpleIcon className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Edit category" : "New category"}
        fields={categoryFields}
        initial={
          ed.item
            ? { name: ed.item.name, iconSlug: ed.item.iconSlug }
            : { iconSlug: "sparkle" }
        }
        onSubmit={ed.item?.id ? form.update(ed.item.id) : form.create}
        onDelete={ed.item?.id ? remove(ed.item.id) : undefined}
      />
    </>
  );
}

/* ---------- Brands ---------- */

function BrandsTab() {
  const brands = useBrandsAll();
  const form = useBrandsForm();
  const remove = useBrandsDelete();
  const ed = useEditor<Brand>();
  const [, setTab] = useSubTab("/beauty");
  const [, setBrandId] = useBrandFilter();
  const [, setCat] = useCategoryFilter();
  return (
    <>
      <AddBar label="Add a brand" onClick={() => ed.create()} />
      <QueryView
        query={brands}
        empty="No brands yet. They appear here as you add products."
      >
        {(rows) => (
          <div className="grid gap-3 md:grid-cols-2">
            {rows.map((b) => (
              <div key={b.id} className="hv-card flex items-center gap-2 p-3">
                <button
                  type="button"
                  disabled={!b.productCount}
                  onClick={() => {
                    void setCat(null);
                    void setBrandId(b.id);
                    void setTab("stock");
                  }}
                  className="tap flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span className="grid h-11 w-11 flex-none place-items-center rounded-2xl bg-sage/50 text-base font-extrabold text-forest">
                    {b.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="min-w-0">
                    <b className="block truncate text-sm">{b.name}</b>
                    <span className="text-xs text-slate">
                      {t("{n} products", { n: b.productCount })}
                      {b.wishlistCount > 0 &&
                        ` · ${t("{n} on the wishlist", { n: b.wishlistCount })}`}
                    </span>
                  </span>
                </button>
                {b.storeUrl && <ShopLink url={b.storeUrl} />}
                <button
                  type="button"
                  onClick={() => ed.edit(b)}
                  aria-label={t("Edit {name}", { name: b.name })}
                  className="tap hit grid h-9 w-9 flex-none place-items-center rounded-full text-slate hover:text-ink"
                >
                  <PencilSimpleIcon className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Edit brand" : "New brand"}
        fields={brandFields}
        initial={ed.item ?? {}}
        onSubmit={ed.item ? form.update(ed.item.id) : form.create}
        onDelete={ed.item ? remove(ed.item.id) : undefined}
      />
    </>
  );
}

/* ---------- Wishlist ---------- */

function WishlistTab() {
  const wish = useWishlistAll();
  const brands = useBrandsAll();
  const form = useWishlistForm();
  const remove = useWishlistDelete();
  const purchase = useWishlistPurchase();
  const ed = useEditor<WishItem>();
  const cats = useCategoryInfo();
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
                    slug={cats.icon(w.category)}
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
                    </span>
                  </button>
                  <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <Chip className={PRIORITY[w.priority][1]}>
                      {t(PRIORITY[w.priority][0])}
                    </Chip>
                    {w.brandStoreUrl && <ShopLink url={w.brandStoreUrl} />}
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
        fields={wishFields(
          (brands.data ?? []).map((b) => b.name),
          cats.options,
        )}
        initial={ed.item ?? { category: "serum", priority: "want" }}
        onSubmit={ed.item ? form.update(ed.item.id) : form.create}
        onDelete={ed.item ? remove(ed.item.id) : undefined}
      />
    </>
  );
}
