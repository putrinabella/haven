"use client";
import { t } from "@/shared/i18n";
import { useState } from "react";
import {
  BarcodeIcon,
  CaretRightIcon,
  MagnifyingGlassIcon,
  PackageIcon,
  PlusCircleIcon,
} from "@phosphor-icons/react";
import BarcodeScannerModal from "@/shared/components/BarcodeScannerModal";
import { useToday } from "@/shared/hooks/use-today";
import { Sheet } from "@/shared/layout/Sheet";
import { useToast } from "@/shared/layout/Toast";
import { FormSheet } from "@/shared/ui/form";
import { CATEGORIES } from "../constants/options";
import {
  newProductBody,
  newProductFields,
  stockBody,
  stockFields,
} from "../constants/fields";
import { useProductsAddStock } from "../products/hooks/useProductsAddStock";
import { useProductsForm } from "../products/hooks/useProductsForm";
import { productsService } from "../products/products.service";
import type { Product } from "../products/products.types";

/** Which step of "add to the shelf" is open (null: none). */
export type ShelfFlow =
  | { mode: "choose" }
  | { mode: "pick" }
  | { mode: "scan" }
  | { mode: "stock"; product: Product }
  | { mode: "new"; barcode?: string; category?: string }
  | null;

/**
 * Adding beauty items, without duplicates:
 * - "Add stock" to a product already on the shelf (pick it, or scan its barcode): new units only.
 * - "New product": the product and its first stock; a scanned barcode nobody has yet lands here, filled in.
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
  const toast = useToast();
  const addStock = useProductsAddStock();
  const form = useProductsForm();
  // A sheet's close event arrives after the next step has opened: only clear the step it belongs to.
  const closeIf = (mode: NonNullable<ShelfFlow>["mode"]) => () =>
    setFlow((f) => (f?.mode === mode ? null : f));

  async function onScan(raw: string) {
    const code = raw.trim();
    if (!code) return;
    try {
      const found =
        products.find((p) => p.barcode === code) ??
        (await productsService.findByBarcode(code));
      if (found) {
        toast(
          t("Found {name}. Add stock.", {
            name: `${found.brand} ${found.name}`,
          }),
        );
        setFlow({ mode: "stock", product: found });
      } else {
        toast("New barcode. Add the product.");
        setFlow({ mode: "new", barcode: code });
      }
    } catch {
      toast("Couldn't look up that barcode. Try again.");
    }
  }

  const stock = flow?.mode === "stock" ? flow.product : null;
  const fresh = flow?.mode === "new" ? flow : null;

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
            text="Already on the shelf: add stock. New: create it with the barcode filled in."
            onClick={() => setFlow({ mode: "scan" })}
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

      <FormSheet
        open={!!stock}
        onClose={closeIf("stock")}
        title={
          stock
            ? t("Add stock: {name}", { name: `${stock.brand} ${stock.name}` })
            : ""
        }
        submitLabel="Add stock"
        fields={stockFields}
        initial={{
          quantity: 1,
          purchaseDate: today,
          price: stock?.defaultPrice ?? null,
        }}
        onSubmit={(v) => addStock({ product: stock!, stock: stockBody(v) })}
      />

      <FormSheet
        open={!!fresh}
        onClose={closeIf("new")}
        title="New product"
        fields={newProductFields(brands)}
        initial={{
          category: fresh?.category || "moisturizer",
          barcode: fresh?.barcode ?? null,
          minStock: 1,
          stockQuantity: 1,
        }}
        onSubmit={(v) => form.create(newProductBody(v))}
      />
    </>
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
                  {p.brand} · {t(CATEGORIES[p.category][0])}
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
