"use client";
import { t } from "@/shared/i18n";
import { useRef, useState } from "react";
import {
  BarcodeIcon,
  CaretRightIcon,
  MagnifyingGlassIcon,
  MinusIcon,
  PackageIcon,
  PlusCircleIcon,
  PlusIcon,
  ShoppingBagIcon,
  SpinnerGapIcon,
} from "@phosphor-icons/react";
import BarcodeScannerModal from "@/shared/components/BarcodeScannerModal";
import { useToday } from "@/shared/hooks/use-today";
import { Sheet } from "@/shared/layout/Sheet";
import { useToast } from "@/shared/layout/Toast";
import { FormSheet, type Values } from "@/shared/ui/form";
import { formatMoney } from "@/shared/utils/format";
import { useCategoryInfo } from "../categories/hooks/useCategoriesAll";
import {
  newProductBody,
  newProductFields,
  stockBody,
  stockFields,
} from "../constants/fields";
import { useExpenseChoices } from "../products/hooks/useExpenseChoices";
import { useHaulSave } from "../products/hooks/useHaulSave";
import { useProductsAddStock } from "../products/hooks/useProductsAddStock";
import { useProductsForm } from "../products/hooks/useProductsForm";
import { productsService } from "../products/products.service";
import type {
  BarcodeLookup,
  NewProductInput,
  Product,
  ProductDraft,
} from "../products/products.types";

/** Which step of "add to the shelf" is open (null: none). */
export type ShelfFlow =
  | { mode: "choose" }
  | { mode: "pick" }
  | { mode: "scan" }
  | { mode: "stock"; product: Product }
  | {
      mode: "new";
      barcode?: string;
      category?: string;
      draft?: ProductDraft | null;
      /** Filling in a new product of a haul: the form keeps it in the haul instead of saving. */
      haulCode?: string;
    }
  | { mode: "haul" }
  | { mode: "review" }
  | null;

/** One scanned barcode in a haul. */
interface HaulItem {
  code: string;
  count: number;
  /** On the shelf already: the haul adds stock to it. */
  product: Product | null;
  looking: boolean;
  /** What the lookup found for a new product, and where. */
  draft: ProductDraft | null;
  source: BarcodeLookup["source"];
  /** The new product as filled in by hand (overrides the draft). */
  values: Values | null;
}

const MAX_COUNT = 20;

const SOURCE_TOAST = {
  wishlist: "From your wishlist. Check and save.",
  openbeautyfacts: "Found it on Open Beauty Facts. Check and save.",
} as const;

/** A complete draft is enough to create the product: brand, name and category. */
const draftIsComplete = (
  d: ProductDraft | null,
): d is ProductDraft & {
  brand: string;
  name: string;
  category: NonNullable<ProductDraft["category"]>;
} => !!d?.brand && !!d.name && !!d.category;

/** The new product a haul item creates, or null while it still needs filling in. */
function newProductOf(item: HaulItem): NewProductInput | null {
  if (item.product) return null;
  if (item.values) {
    const body = newProductBody({ ...item.values, stockQuantity: item.count });
    return {
      ...(body as unknown as NewProductInput),
      stock: body.stock ?? { quantity: item.count },
    };
  }
  if (!draftIsComplete(item.draft)) return null;
  return {
    barcode: item.code,
    brand: item.draft.brand,
    name: item.draft.name,
    category: item.draft.category,
    minStock: 1,
    stock: { quantity: item.count },
  };
}

const itemPrice = (item: HaulItem) => {
  const price = item.product
    ? item.product.defaultPrice
    : ((item.values?.defaultPrice as string | null | undefined) ?? null);
  return price ? Number(price) * item.count : null;
};

/**
 * Adding beauty items, without duplicates:
 * - "Add stock" to a product already on the shelf (pick it, or scan its barcode): new units only.
 * - "New product": the product and its first stock. A scanned barcode nobody has yet lands here,
 *   filled in from the wishlist or Open Beauty Facts when they know it.
 * - "Scan a haul": scan everything from one trip, check the list, save it all at once.
 */
export function AddToShelf({
  flow,
  setFlow,
  products,
  brands,
}: {
  flow: ShelfFlow;
  setFlow: (f: ShelfFlow | ((f: ShelfFlow) => ShelfFlow)) => void;
  /** The shelf as loaded (for picking and an instant, offline-friendly barcode match). */
  products: Product[];
  /** Brand names, suggested while typing. */
  brands: string[];
}) {
  const { today } = useToday();
  const cats = useCategoryInfo();
  const toast = useToast();
  const addStock = useProductsAddStock();
  const form = useProductsForm();
  const money = useExpenseChoices();
  const [haul, setHaul] = useState<HaulItem[]>([]);
  // The haul as of the last scan, for scans that arrive before React re-renders.
  const haulRef = useRef<HaulItem[]>([]);
  const updateHaul = (fn: (h: HaulItem[]) => HaulItem[]) => {
    haulRef.current = fn(haulRef.current);
    setHaul(haulRef.current);
  };
  // A sheet's close event arrives after the next step has opened: only clear the step it belongs to.
  const closeIf = (mode: NonNullable<ShelfFlow>["mode"]) => () =>
    setFlow((f) => (f?.mode === mode ? null : f));

  /** What a barcode is: a product on the shelf, or what the lookup knows about a new one. */
  async function identify(
    code: string,
  ): Promise<{ product: Product } | { lookup: BarcodeLookup }> {
    const local = products.find((p) => p.barcode === code);
    if (local) return { product: local };
    let lookup: BarcodeLookup;
    try {
      lookup = await productsService.lookup(code);
    } catch {
      // Offline or the lookup failed: it can still be added by hand.
      return { lookup: { source: null, productId: null, draft: null } };
    }
    if (lookup.source === "shelf") {
      const product = await productsService.getDetail(lookup.productId);
      if (product) return { product };
    }
    return { lookup };
  }

  async function onScan(raw: string) {
    const code = raw.trim();
    if (!code) return;
    try {
      const found = await identify(code);
      if ("product" in found) {
        const p = found.product;
        toast(t("Found {name}. Add stock.", { name: `${p.brand} ${p.name}` }));
        setFlow({ mode: "stock", product: p });
        return;
      }
      const { source, draft } = found.lookup;
      toast(
        source === "wishlist" || source === "openbeautyfacts"
          ? SOURCE_TOAST[source]
          : "New barcode. Add the product.",
      );
      setFlow({ mode: "new", barcode: code, draft });
    } catch {
      toast("Couldn't look up that barcode. Try again.");
    }
  }

  function onHaulScan(raw: string) {
    const code = raw.trim();
    if (!code) return;
    const seen = haulRef.current.find((i) => i.code === code);
    if (seen) {
      updateHaul((h) =>
        h.map((i) =>
          i.code === code
            ? { ...i, count: Math.min(MAX_COUNT, i.count + 1) }
            : i,
        ),
      );
      return;
    }
    const local = products.find((p) => p.barcode === code) ?? null;
    updateHaul((h) => [
      {
        code,
        count: 1,
        product: local,
        looking: !local,
        draft: null,
        source: local ? "shelf" : null,
        values: null,
      },
      ...h,
    ]);
    if (local) return;
    void identify(code).then((found) =>
      updateHaul((h) =>
        h.map((i) =>
          i.code !== code
            ? i
            : "product" in found
              ? {
                  ...i,
                  looking: false,
                  product: found.product,
                  source: "shelf",
                }
              : {
                  ...i,
                  looking: false,
                  draft: found.lookup.draft,
                  source: found.lookup.source,
                },
        ),
      ),
    );
  }

  const stock = flow?.mode === "stock" ? flow.product : null;
  const fresh = flow?.mode === "new" ? flow : null;
  const freshItem = fresh?.haulCode
    ? haul.find((i) => i.code === fresh.haulCode)
    : undefined;

  return (
    <>
      <Sheet
        open={flow?.mode === "choose"}
        onClose={closeIf("choose")}
        title={t("Add to the shelf")}
      >
        <div className="grid gap-2.5">
          <Choice
            icon={BarcodeIcon}
            title="Scan barcode"
            text="Already on the shelf: add stock. New: create it with the details filled in."
            onClick={() => setFlow({ mode: "scan" })}
          />
          <Choice
            icon={ShoppingBagIcon}
            title={haul.length ? "Continue your haul" : "Scan a haul"}
            text={
              haul.length
                ? t(
                    haul.length === 1
                      ? "1 item scanned so far."
                      : "{n} items scanned so far.",
                    { n: haul.length },
                  )
                : "Back from shopping? Scan everything, then save it all at once."
            }
            onClick={() => setFlow({ mode: haul.length ? "review" : "haul" })}
          />
          <Choice
            icon={PackageIcon}
            title="Add stock to a product"
            text="Pick one you already have and add more."
            disabled={!products.length}
            onClick={() => setFlow({ mode: "pick" })}
          />
          <Choice
            icon={PlusCircleIcon}
            title="New product"
            text="Brand, name, category and how many you have."
            onClick={() => setFlow({ mode: "new" })}
          />
        </div>
      </Sheet>

      <Sheet
        open={flow?.mode === "pick"}
        onClose={closeIf("pick")}
        title={t("Add stock to…")}
      >
        {flow?.mode === "pick" && (
          <ProductPicker
            products={products}
            onPick={(product) => setFlow({ mode: "stock", product })}
            onNew={() => setFlow({ mode: "new" })}
          />
        )}
      </Sheet>

      <BarcodeScannerModal
        isOpen={flow?.mode === "scan"}
        onClose={closeIf("scan")}
        onScanSuccess={(text) => void onScan(text)}
      />

      <BarcodeScannerModal
        isOpen={flow?.mode === "haul"}
        title="Scan a haul"
        continuous
        doneLabel={
          haul.length
            ? t(haul.length === 1 ? "Review 1 item" : "Review {n} items", {
                n: haul.length,
              })
            : "Done"
        }
        onClose={() =>
          setFlow((f) =>
            f?.mode === "haul"
              ? haulRef.current.length
                ? { mode: "review" }
                : null
              : f,
          )
        }
        onScanSuccess={onHaulScan}
      >
        {haul.length > 0 && (
          <ul className="grid gap-1.5">
            {haul.map((i) => (
              <li
                key={i.code}
                className="flex items-center gap-2 rounded-xl bg-base-200 px-3 py-2 text-sm"
              >
                <b className="w-8 flex-none">×{i.count}</b>
                <span className="min-w-0 flex-1 truncate">{itemTitle(i)}</span>
                {i.looking && (
                  <SpinnerGapIcon className="h-4 w-4 flex-none animate-spin" />
                )}
              </li>
            ))}
          </ul>
        )}
      </BarcodeScannerModal>

      <Sheet
        open={flow?.mode === "review"}
        onClose={closeIf("review")}
        title={t("Your haul")}
      >
        {flow?.mode === "review" && (
          <HaulReview
            items={haul}
            today={today}
            money={money}
            setCount={(code, count) =>
              updateHaul((h) =>
                count < 1
                  ? h.filter((i) => i.code !== code)
                  : h.map((i) =>
                      i.code === code
                        ? { ...i, count: Math.min(MAX_COUNT, count) }
                        : i,
                    ),
              )
            }
            onFill={(i) =>
              setFlow({
                mode: "new",
                barcode: i.code,
                draft: i.draft,
                haulCode: i.code,
              })
            }
            onScanMore={() => setFlow({ mode: "haul" })}
            onDiscard={() => {
              updateHaul(() => []);
              setFlow(null);
            }}
            onSaved={() => {
              updateHaul(() => []);
              setFlow(null);
            }}
          />
        )}
      </Sheet>

      <FormSheet
        open={!!stock}
        onClose={closeIf("stock")}
        title={
          stock
            ? t("Add stock: {name}", { name: `${stock.brand} ${stock.name}` })
            : ""
        }
        submitLabel="Add stock"
        fields={stockFields(money)}
        initial={{
          quantity: 1,
          purchaseDate: today,
          price: stock?.defaultPrice ?? null,
          ...money.initial(),
        }}
        onSubmit={(v) =>
          addStock({
            product: stock!,
            stock: { ...stockBody(v), ...money.pick(v) },
          })
        }
      />

      <FormSheet
        open={!!fresh}
        onClose={closeIf("new")}
        title={fresh?.haulCode ? "New in your haul" : "New product"}
        submitLabel={fresh?.haulCode ? "Done" : "Save"}
        // In a haul, the haul records the expense for everything at once.
        fields={newProductFields(
          brands,
          cats.options,
          fresh?.haulCode ? undefined : money,
        )}
        initial={
          freshItem?.values ?? {
            category:
              fresh?.draft?.category || fresh?.category || "moisturizer",
            brand: fresh?.draft?.brand ?? null,
            name: fresh?.draft?.name ?? null,
            barcode: fresh?.barcode ?? null,
            minStock: 1,
            stockQuantity: freshItem?.count ?? 1,
            ...(fresh?.haulCode ? {} : money.initial()),
          }
        }
        onSubmit={async (v) => {
          if (!fresh?.haulCode) {
            await form.create({ ...newProductBody(v), ...money.pick(v) });
            return;
          }
          const code = fresh.haulCode;
          const count = Math.max(1, Number(v.stockQuantity ?? 1));
          updateHaul((h) =>
            h.map((i) => (i.code === code ? { ...i, values: v, count } : i)),
          );
          setFlow({ mode: "review" });
        }}
      />
    </>
  );
}

function itemTitle(i: HaulItem) {
  if (i.product) return `${i.product.brand} ${i.product.name}`;
  const d = (i.values ?? i.draft) as {
    brand?: string | null;
    name?: string | null;
  } | null;
  if (d?.name) return `${d.brand ?? ""} ${d.name}`.trim();
  return i.looking ? t("Looking up {code}…", { code: i.code }) : i.code;
}

/** The haul before saving: counts, what still needs filling in, the expense, then one save. */
function HaulReview({
  items,
  today,
  money,
  setCount,
  onFill,
  onScanMore,
  onDiscard,
  onSaved,
}: {
  items: HaulItem[];
  today: string;
  money: ReturnType<typeof useExpenseChoices>;
  setCount: (code: string, count: number) => void;
  onFill: (i: HaulItem) => void;
  onScanMore: () => void;
  onDiscard: () => void;
  onSaved: () => void;
}) {
  const save = useHaulSave();
  const [purchaseDate, setPurchaseDate] = useState(today);
  const [expense, setExpense] = useState<Values>(money.initial);
  const [error, setError] = useState<string | null>(null);
  const units = items.reduce((n, i) => n + i.count, 0);
  const pending = items.filter((i) => !i.product && !newProductOf(i));
  const priced = items.map(itemPrice);
  const total = priced.reduce<number>((s, p) => s + (p ?? 0), 0);
  const unpriced = priced.filter((p) => p === null).length;
  const canExpense = money.accounts.length > 0 && money.categories.length > 0;

  async function submit() {
    setError(null);
    try {
      await save({
        purchaseDate,
        restock: items
          .filter((i) => i.product)
          .map((i) => ({ productId: i.product!.id, quantity: i.count })),
        create: items
          .map(newProductOf)
          .filter((c): c is NewProductInput => !!c),
        ...money.pick(expense),
      });
      onSaved();
    } catch (e) {
      setError(
        e instanceof Error && e.message
          ? e.message
          : t("Couldn't save the haul. Try again."),
      );
    }
  }

  if (!items.length)
    return (
      <div className="grid gap-3 text-center">
        <p className="text-sm text-slate">{t("Nothing scanned yet.")}</p>
        <button
          type="button"
          onClick={onScanMore}
          className="tap rounded-full bg-forest px-4 py-3 text-sm font-bold text-white"
        >
          {t("Start scanning")}
        </button>
      </div>
    );

  return (
    <div className="grid min-w-0 gap-4">
      <ul className="grid min-w-0 gap-2">
        {items.map((i) => {
          const ready = !!i.product || !!newProductOf(i);
          return (
            <li
              key={i.code}
              className="flex min-w-0 items-center gap-2 rounded-2xl border border-line bg-surf p-3"
            >
              <span className="min-w-0 flex-1">
                <b className="block truncate text-sm">{itemTitle(i)}</b>
                <span className="block truncate text-xs text-slate">
                  {i.product
                    ? t("On the shelf · adds stock")
                    : i.looking
                      ? t("Looking it up…")
                      : ready
                        ? i.values
                          ? t("New product")
                          : t(
                              i.source === "wishlist"
                                ? "New · from your wishlist"
                                : "New · from Open Beauty Facts",
                            )
                        : t("New · needs a name")}
                  {!i.product && !i.looking && (
                    <>
                      {" · "}
                      <button
                        type="button"
                        onClick={() => onFill(i)}
                        className="tap font-bold text-forest underline"
                      >
                        {t(ready ? "Edit" : "Fill in")}
                      </button>
                    </>
                  )}
                </span>
              </span>
              <span className="flex flex-none items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCount(i.code, i.count - 1)}
                  aria-label={t(i.count === 1 ? "Remove" : "One less")}
                  className="tap hit grid h-8 w-8 place-items-center rounded-full border border-line"
                >
                  <MinusIcon className="h-3.5 w-3.5" weight="bold" />
                </button>
                <b className="w-6 text-center text-sm">{i.count}</b>
                <button
                  type="button"
                  onClick={() => setCount(i.code, i.count + 1)}
                  aria-label={t("One more")}
                  className="tap hit grid h-8 w-8 place-items-center rounded-full border border-line"
                >
                  <PlusIcon className="h-3.5 w-3.5" weight="bold" />
                </button>
              </span>
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        onClick={onScanMore}
        className="tap inline-flex items-center justify-center gap-1.5 text-sm font-bold text-forest"
      >
        <BarcodeIcon className="h-4 w-4" /> {t("Scan more")}
      </button>

      <label className="grid min-w-0 gap-1 text-xs font-bold text-slate">
        {t("Bought on")}
        <input
          type="date"
          value={purchaseDate}
          max={today}
          onChange={(e) => setPurchaseDate(e.target.value || today)}
          className="hv-input w-full min-w-0 rounded-2xl border border-line bg-surf px-3.5 py-2.5 text-sm text-ink"
        />
      </label>

      {canExpense && (
        <div className="grid gap-2 rounded-2xl border border-line bg-surf p-3">
          <label className="flex items-center justify-between gap-3 text-sm font-bold">
            <span>
              {t("Record it as an expense")}
              <span className="block text-xs font-semibold text-slate">
                {total > 0
                  ? t("Total {amount}", { amount: formatMoney(String(total)) })
                  : t("Set prices first: none of these has one.")}
                {total > 0 &&
                  unpriced > 0 &&
                  ` · ${t(unpriced === 1 ? "1 item has no price" : "{n} items have no price", { n: unpriced })}`}
              </span>
            </span>
            <input
              type="checkbox"
              className="toggle toggle-primary"
              checked={!!expense.recordExpense}
              disabled={total <= 0}
              onChange={(e) =>
                setExpense((x) => ({ ...x, recordExpense: e.target.checked }))
              }
            />
          </label>
          {!!expense.recordExpense && total > 0 && (
            <div className="grid grid-cols-2 gap-2 [&>*]:min-w-0">
              {(
                [
                  ["accountId", "From account", money.accounts],
                  ["categoryId", "Category", money.categories],
                ] as const
              ).map(([name, label, options]) => (
                <label
                  key={name}
                  className="grid min-w-0 gap-1 text-xs font-bold text-slate"
                >
                  {t(label)}
                  <select
                    value={(expense[name] as string) ?? ""}
                    onChange={(e) =>
                      setExpense((x) => ({ ...x, [name]: e.target.value }))
                    }
                    className="hv-input w-full min-w-0 rounded-2xl border border-line bg-surf px-3 py-2.5 text-sm text-ink"
                  >
                    {options.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      {pending.length > 0 && (
        <p className="text-center text-xs font-bold text-terra">
          {t(
            pending.length === 1
              ? "Fill in the new product first."
              : "Fill in the {n} new products first.",
            { n: pending.length },
          )}
        </p>
      )}
      {error && (
        <p role="alert" className="text-center text-xs font-bold text-terra">
          {t(error)}
        </p>
      )}
      <button
        type="button"
        disabled={pending.length > 0 || save.isPending}
        onClick={() => void submit()}
        className="tap rounded-full bg-forest px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
      >
        {save.isPending
          ? t("Saving…")
          : t(
              units === 1
                ? "Add 1 item to the shelf"
                : "Add {n} items to the shelf",
              {
                n: units,
              },
            )}
      </button>
      <button
        type="button"
        onClick={onDiscard}
        className="tap text-xs font-bold text-slate underline"
      >
        {t("Discard this haul")}
      </button>
    </div>
  );
}

function Choice({
  icon: Icon,
  title,
  text,
  onClick,
  disabled,
}: {
  icon: typeof BarcodeIcon;
  title: string;
  text: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="tap hv-card flex w-full items-center gap-3 p-3.5 text-left disabled:opacity-50"
    >
      <span className="grid h-11 w-11 flex-none place-items-center rounded-2xl bg-sage/50 text-forest">
        <Icon className="h-6 w-6" />
      </span>
      <span className="min-w-0 flex-1">
        <b className="block text-sm">{t(title)}</b>
        <span className="text-xs text-slate">{t(text)}</span>
      </span>
      <CaretRightIcon className="h-4 w-4 flex-none text-slate" />
    </button>
  );
}

/** Search the shelf by brand, name or barcode and pick one. */
function ProductPicker({
  products,
  onPick,
  onNew,
}: {
  products: Product[];
  onPick: (p: Product) => void;
  onNew: () => void;
}) {
  const [q, setQ] = useState("");
  const { name: categoryName } = useCategoryInfo();
  const needle = q.trim().toLowerCase();
  const hits = products.filter(
    (p) =>
      !needle ||
      `${p.brand} ${p.name} ${p.barcode ?? ""}`.toLowerCase().includes(needle),
  );
  return (
    <>
      <label className="relative mb-3 block">
        <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("Brand, name or barcode")}
          aria-label={t("Search products")}
          className="hv-input w-full rounded-2xl border border-line bg-surf py-2.5 pr-3.5 pl-10 text-sm"
        />
      </label>
      <ul className="grid gap-2">
        {hits.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onPick(p)}
              className="tap flex w-full items-center gap-3 rounded-2xl border border-line bg-surf p-3 text-left"
            >
              <span className="min-w-0 flex-1">
                <b className="block truncate text-sm">{p.name}</b>
                <span className="block truncate text-xs text-slate">
                  {p.brand} · {categoryName(p.category)}
                </span>
              </span>
              <span className="flex-none text-xs font-bold text-slate">
                {t("{n} in stock", { n: p.backupCount + p.openedCount })}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {!hits.length && (
        <p className="py-4 text-center text-sm text-slate">
          {t("Nothing matches.")}{" "}
          <button
            type="button"
            onClick={onNew}
            className="tap font-bold text-forest underline"
          >
            {t("Create it as a new product")}
          </button>
        </p>
      )}
    </>
  );
}
