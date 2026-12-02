"use client";
import { parseAsString, useQueryState } from "nuqs";
import {
  ArrowRightIcon,
  PackageIcon,
  StorefrontIcon,
} from "@phosphor-icons/react";
import { useEditor } from "@/shared/hooks/use-resource";
import { useToday } from "@/shared/hooks/use-today";
import { SubTabs, useSubTab } from "@/shared/layout/SubTabs";
import { FormSheet, optionsOf } from "@/shared/ui/form";
import { AddBar, Bar, Chip, IconTile, QueryView, tone } from "@/shared/ui/kit";
import { formatDay, formatMoney } from "@/shared/utils/format";
import {
  CATEGORIES,
  PRIORITY,
  STORE_KINDS,
  productFields,
  storeFields,
  useBeautyCrud,
  useCategories,
  useOpenedUnits,
  useProducts,
  useStores,
  useWishlist,
  wishFields,
  type BeautyCategory,
  type Product,
  type Store,
  type WishItem,
} from "../api";

export function BeautyScreen() {
  const [tab] = useSubTab("/beauty");
  return (
    <div className="fade-in">
      <SubTabs section="/beauty" />
      {tab === "stock" && <StockTab />}
      {tab === "cats" && <CategoriesTab />}
      {tab === "stores" && <StoresTab />}
      {tab === "wish" && <WishlistTab />}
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
  const products = useProducts();
  const opened = useOpenedUnits();
  const stores = useStores();
  const crud = useBeautyCrud("/beauty/products");
  const units = useBeautyCrud("/beauty/units");
  const ed = useEditor<Product>();
  const [cat, setCat] = useCategoryFilter();
  const storeOptions = optionsOf(stores.data);

  const present = [
    ...new Set(products.data?.items.map((p) => p.category) ?? []),
  ];

  return (
    <>
      <AddBar label="Tambah produk" onClick={() => ed.create()} />
      {present.length > 1 && (
        <div className="hs mb-2 flex gap-2 pb-2">
          {[
            ["", "Semua"] as const,
            ...present.map((c) => [c, CATEGORIES[c][0]] as const),
          ].map(([v, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => setCat(v || null)}
              className={`tap flex-none rounded-full border px-3.5 py-1.5 text-xs font-bold ${cat === v ? "border-forest bg-forest text-white" : "border-line bg-surf text-slate"}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <QueryView
        query={products}
        isEmpty={(d) => !d.items.some((p) => !cat || p.category === cat)}
        empty={
          cat
            ? "Belum ada produk di kategori ini."
            : "Belum ada produk. Catat skincare dan makeup yang kalian pakai."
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
                          {p.brand} · {CATEGORIES[p.category][0]}
                        </span>
                      </span>
                      <Chip className={status[1]}>{status[0]}</Chip>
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
                        <p className="mt-1.5 text-[11px] text-slate">
                          {pao
                            ? left! < 0
                              ? `Lewat masa pakai sejak ${formatDay(pao)}`
                              : `Dibuka ${formatDay(unit.openedDate!)} · aman sampai ${formatDay(pao)}`
                            : `Dibuka ${unit.openedDate ? formatDay(unit.openedDate) : ""}`}
                        </p>
                      </>
                    )}
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate">
                        {p.openedCount + p.backupCount > 0 ? (
                          <>
                            {p.openedCount} dipakai · {p.backupCount} cadangan
                          </>
                        ) : (
                          "Habis"
                        )}
                      </span>
                      <span className="flex gap-1.5">
                        {unit && (
                          <button
                            type="button"
                            onClick={() =>
                              units.action(
                                "PATCH",
                                `/${unit.id}`,
                                { status: "finished" },
                                "Ditandai habis",
                              )
                            }
                            className="tap h-9 rounded-full border border-line px-3 text-xs font-bold text-slate"
                          >
                            Habis
                          </button>
                        )}
                        {p.backupCount > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              crud.action(
                                "POST",
                                `/${p.id}/use`,
                                { openedDate: today },
                                "Cadangan dibuka",
                              )
                            }
                            className="tap h-9 rounded-full border border-line px-3 text-xs font-bold text-forest"
                          >
                            Buka
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            crud.action(
                              "POST",
                              `/${p.id}/refill`,
                              { status: "backup", purchaseDate: today },
                              `${p.name} di-restock`,
                            )
                          }
                          className="tap inline-flex h-9 items-center gap-1 rounded-full bg-sage/60 px-3.5 text-xs font-bold text-forest"
                        >
                          <PackageIcon className="h-3.5 w-3.5" /> Restock
                        </button>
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
        title={ed.item ? "Ubah produk" : "Produk baru"}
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
          return ed.item ? crud.update(ed.item.id)(body) : crud.create(body);
        }}
        onDelete={ed.item ? crud.remove(ed.item.id) : undefined}
      />
    </>
  );
}

/* ---------- Categories ---------- */

function CategoriesTab() {
  const cats = useCategories();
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
              <b className="mt-3 block text-sm">{CATEGORIES[c.category][0]}</b>
              <span className="text-xs text-slate">
                {c.count} produk
                {c.lowStock > 0 && (
                  <span className="font-bold text-terra">
                    {" "}
                    · {c.lowStock} menipis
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
  const stores = useStores();
  const crud = useBeautyCrud("/beauty/stores");
  const ed = useEditor<Store>();
  const kindLabel = (k: string) =>
    STORE_KINDS.find((x) => x.value === k)?.label ?? k;
  return (
    <>
      <AddBar label="Tambah toko" onClick={() => ed.create()} />
      <QueryView
        query={stores}
        empty="Belum ada toko. Simpan toko langganan biar gampang restock."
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
                    {kindLabel(s.kind)}
                    {s.platform && ` · ${s.platform}`}
                  </span>
                  {s.note && (
                    <span className="mt-1 block text-xs text-slate">
                      {s.note}
                    </span>
                  )}
                  <span className="mt-2 flex flex-wrap gap-1">
                    <Chip>{s.productCount} produk</Chip>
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
        title={ed.item ? "Ubah toko" : "Toko baru"}
        fields={storeFields}
        initial={ed.item ?? { kind: "marketplace" }}
        onSubmit={ed.item ? crud.update(ed.item.id) : crud.create}
        onDelete={ed.item ? crud.remove(ed.item.id) : undefined}
      />
    </>
  );
}

/* ---------- Wishlist ---------- */

function WishlistTab() {
  const wish = useWishlist();
  const stores = useStores();
  const crud = useBeautyCrud("/beauty/wishlist");
  const ed = useEditor<WishItem>();
  const storeName = (id: string | null) =>
    stores.data?.find((s) => s.id === id)?.name;
  return (
    <>
      <AddBar label="Tambah ke wishlist" onClick={() => ed.create()} />
      <QueryView
        query={wish}
        empty="Wishlist kosong. Tambahkan produk incaran."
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
                      {PRIORITY[w.priority][0]}
                    </Chip>
                  </span>
                  <span className="mt-auto flex items-center justify-between pt-2">
                    <b className="text-sm">
                      {w.estimatedPrice ? formatMoney(w.estimatedPrice) : ""}
                    </b>
                    <button
                      type="button"
                      onClick={() =>
                        crud.action(
                          "POST",
                          `/${w.id}/move-to-shelf`,
                          { status: "backup" },
                          "Dipindah ke Stock",
                        )
                      }
                      className="tap inline-flex items-center gap-1 rounded-full bg-forest px-3 py-2 text-xs font-bold text-white"
                    >
                      Sudah beli <ArrowRightIcon className="h-3 w-3" />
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
        title={ed.item ? "Ubah wishlist" : "Wishlist baru"}
        fields={wishFields(optionsOf(stores.data))}
        initial={ed.item ?? { category: "serum", priority: "want" }}
        onSubmit={ed.item ? crud.update(ed.item.id) : crud.create}
        onDelete={ed.item ? crud.remove(ed.item.id) : undefined}
      />
    </>
  );
}
