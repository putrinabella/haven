"use client";
import { t } from "@/shared/i18n";
import { useEffect, useState } from "react";
import { parseAsString, useQueryState } from "nuqs";
import {
  PencilSimpleIcon,
  PrinterIcon,
  QrCodeIcon,
  ScanIcon,
  ShieldCheckIcon,
  WrenchIcon,
} from "@phosphor-icons/react";
import BarcodeScannerModal from "@/shared/components/BarcodeScannerModal";
import { useAccountsAll } from "@/features/finance/accounts/hooks/useAccountsAll";
import { useCategoriesAll } from "@/features/finance/categories/hooks/useCategoriesAll";
import { useEditor } from "@/shared/hooks/use-editor";
import { useToday } from "@/shared/hooks/use-today";
import { Sheet } from "@/shared/layout/Sheet";
import { SubTabs, useSubTab } from "@/shared/layout/SubTabs";
import { TabBoundary } from "@/shared/ui/TabBoundary";
import { useToast } from "@/shared/layout/Toast";
import { FormSheet } from "@/shared/ui/form";
import {
  AddBar,
  Check,
  Chip,
  IconTile,
  QueryView,
  Section,
  tone,
} from "@/shared/ui/kit";
import {
  formatDay,
  formatMoney,
  formatMoneyShort,
  relativeDays,
} from "@/shared/utils/format";
import { useAssetsAll } from "../assets/hooks/useAssetsAll";
import { useAssetsDelete } from "../assets/hooks/useAssetsDelete";
import { useAssetsDetail } from "../assets/hooks/useAssetsDetail";
import { useAssetsForm } from "../assets/hooks/useAssetsForm";
import { useAssetsServiceAdd } from "../assets/hooks/useAssetsServiceAdd";
import { useAssetsServiceDelete } from "../assets/hooks/useAssetsServiceDelete";
import { assetsService } from "../assets/assets.service";
import type { Asset } from "../assets/assets.types";
import { CATEGORIES, SERVICE_KINDS, WARRANTY_TONE } from "../constants/options";
import { assetFields, serviceFields } from "../constants/fields";
import { labelUrl, qrSvgPath, toAssetBody } from "../utils/asset";
import ActionButton from "@/shared/components/ActionButton";

/** Warranty status without the word "warranty", for the Warranty tab where it is implied. */
const WARRANTY_SHORT: Record<string, string> = {
  none: "None",
  active: "Active",
  expiring: "Ending soon",
  expired: "Ended",
};

export function AssetsScreen() {
  const [tab] = useSubTab("/assets");
  const [openId, setOpenId] = useState<string>();
  const [code, setCode] = useQueryState("code", parseAsString);
  const [scan, setScan] = useState(false);
  const { today } = useToday();
  const toast = useToast();

  // A scanned label opens /assets?code=HAV-0003: look it up and open the asset.
  useEffect(() => {
    if (!code) return;
    let alive = true;
    assetsService
      .byCode(code, today)
      .then((a) => alive && setOpenId(a.id))
      .catch(() => alive && toast("Label not recognised"))
      .finally(() => alive && void setCode(null));
    return () => {
      alive = false;
    };
  }, [code, today, toast, setCode]);

  return (
    <div className="fade-in">
      <SubTabs section="/assets" />
      <TabBoundary key={tab}>
        {tab === "list" && (
          <AssetList onOpen={setOpenId} onScan={() => setScan(true)} />
        )}
        {tab === "svc" && <ServiceTab onOpen={setOpenId} />}
        {tab === "warr" && <WarrantyTab onOpen={setOpenId} />}
        {tab === "label" && <LabelsTab />}
      </TabBoundary>
      <AssetSheet id={openId} onClose={() => setOpenId(undefined)} />
      <BarcodeScannerModal
        isOpen={scan}
        onClose={() => setScan(false)}
        title={t("Scan an asset label")}
        onScanSuccess={(text) => {
          setScan(false);
          const m = /HAV-?\d+/i.exec(text) ?? /^\s*\d+\s*$/.exec(text);
          if (m) void setCode(m[0].trim().toUpperCase());
          else toast("Not a Haven label");
        }}
      />
    </div>
  );
}

function AssetCard({ a, onOpen }: { a: Asset; onOpen: (id: string) => void }) {
  const w = a.warranty ? WARRANTY_TONE[a.warranty.status] : null;
  const svc = a.daysUntilService;
  return (
    <button
      type="button"
      onClick={() => onOpen(a.id)}
      className="tap hv-card flex w-full items-center gap-3 p-3.5 text-left"
    >
      <IconTile slug={CATEGORIES[a.category][1]} />
      <span className="min-w-0 flex-1">
        <b className="block truncate text-sm">{a.name}</b>
        <span className="block truncate text-xs text-slate">
          {[a.brandModel, a.location].filter(Boolean).join(" · ") ||
            t(CATEGORIES[a.category][0])}
        </span>
        <span className="mt-1.5 flex flex-wrap gap-1">
          <Chip className={tone.outline}>{a.code}</Chip>
          {w && a.warranty?.status !== "none" && (
            <Chip className={w[1]}>{t(w[0])}</Chip>
          )}
          {svc !== null && svc <= 30 && (
            <Chip className={svc < 0 ? tone.bad : tone.warn}>
              {svc < 0
                ? t("Service {n} days late", { n: -svc })
                : t("Service {when}", {
                    when: relativeDays(svc).toLowerCase(),
                  })}
            </Chip>
          )}
        </span>
      </span>
    </button>
  );
}

function AssetList({
  onOpen,
  onScan,
}: {
  onOpen: (id: string) => void;
  /** Scan a printed QR label to open its asset (same place as Scan in Beauty). */
  onScan: () => void;
}) {
  const { today, tz } = useToday();
  const assets = useAssetsAll();
  const form = useAssetsForm();
  const ed = useEditor<Asset>();
  const [cat, setCat] = useState("");
  return (
    <>
      <AddBar label="Add an asset" onClick={() => ed.create()}>
        <ActionButton
          variant="soft"
          size="lg"
          icon={ScanIcon}
          onClick={onScan}
          aria-label={t("Scan label")}
        >
          {t("Scan")}
        </ActionButton>
      </AddBar>
      <QueryView
        query={assets}
        isEmpty={(d) => !d.items.length}
        empty="No assets yet. Log electronics and furniture so no warranty or service is missed."
      >
        {(d) => (
          <>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                ["Assets", String(d.summary.count)],
                ["Value", formatMoneyShort(d.summary.totalValue)],
                ["Needs service", String(d.summary.serviceDue)],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="hv-card p-3"
                  title={
                    k === "Value"
                      ? formatMoney(d.summary.totalValue)
                      : undefined
                  }
                >
                  <p className="text-xs font-bold text-slate">{t(k)}</p>
                  <p className="truncate text-sm font-extrabold">{v}</p>
                </div>
              ))}
            </div>
            <div className="hs my-3 flex gap-2">
              {[
                ["", "All"],
                ...[...new Set(d.items.map((a) => a.category))].map((c) => [
                  c,
                  CATEGORIES[c][0],
                ]),
              ].map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setCat(v!)}
                  className={`tap flex-none rounded-full border px-3.5 py-1.5 text-xs font-bold ${cat === v ? "border-forest bg-forest text-white" : "border-line bg-surf text-slate"}`}
                >
                  {t(label)}
                </button>
              ))}
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {d.items
                .filter((a) => !cat || a.category === cat)
                .map((a) => (
                  <AssetCard key={a.id} a={a} onOpen={onOpen} />
                ))}
            </div>
          </>
        )}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title="New asset"
        fields={assetFields}
        initial={{ purchasedOn: today, category: "electronics" }}
        onSubmit={(v) => form.create({ ...toAssetBody(v), tz })}
      />
    </>
  );
}

function ServiceTab({ onOpen }: { onOpen: (id: string) => void }) {
  const assets = useAssetsAll();
  return (
    <QueryView
      query={assets}
      isEmpty={(d) => !d.items.some((a) => a.serviceIntervalMonths)}
      empty="No assets with a service schedule yet. Fill in “Service every (months)” on the asset."
    >
      {(d) => {
        const scheduled = d.items
          .filter((a) => a.nextServiceOn)
          .sort(
            (a, b) => (a.daysUntilService ?? 0) - (b.daysUntilService ?? 0),
          );
        return (
          <div className="hv-card divide-y divide-line">
            {scheduled.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => onOpen(a.id)}
                className="tap flex w-full items-center gap-3 p-3.5 text-left"
              >
                <IconTile
                  slug="wrench"
                  bg={
                    a.daysUntilService! < 0 ? "var(--color-blush)" : undefined
                  }
                  fg={
                    a.daysUntilService! < 0 ? "var(--color-terra)" : undefined
                  }
                />
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-sm">{a.name}</b>
                  <span className="text-xs text-slate">
                    {t("Every {n} months · last", {
                      n: a.serviceIntervalMonths,
                    })}{" "}
                    {a.lastServicedOn
                      ? formatDay(a.lastServicedOn)
                      : t("never")}
                  </span>
                </span>
                <span className="text-right text-xs">
                  <b className="block">{formatDay(a.nextServiceOn!)}</b>
                  <span
                    className={
                      a.daysUntilService! < 0
                        ? "font-bold text-terra"
                        : "text-slate"
                    }
                  >
                    {relativeDays(a.daysUntilService)}
                  </span>
                </span>
              </button>
            ))}
          </div>
        );
      }}
    </QueryView>
  );
}

function WarrantyTab({ onOpen }: { onOpen: (id: string) => void }) {
  const assets = useAssetsAll();
  return (
    <QueryView
      query={assets}
      isEmpty={(d) => !d.items.some((a) => a.warrantyMonths)}
      empty="No assets under warranty yet."
    >
      {(d) => {
        const list = d.items
          .filter((a) => a.warranty && a.warranty.status !== "none")
          .sort(
            (a, b) => (a.warranty!.daysLeft ?? 0) - (b.warranty!.daysLeft ?? 0),
          );
        const active = list.filter((a) => a.warranty!.status !== "expired");
        const expired = list.filter((a) => a.warranty!.status === "expired");
        const row = (a: Asset) => {
          const cls = WARRANTY_TONE[a.warranty!.status][1];
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => onOpen(a.id)}
              className="tap flex w-full items-center gap-3 p-3.5 text-left"
            >
              <IconTile slug="shield-check" />
              <span className="min-w-0 flex-1">
                <b className="block truncate text-sm">{a.name}</b>
                <span className="text-xs text-slate">
                  {t("Until {date}", {
                    date: formatDay(a.warranty!.endsOn!, true),
                  })}{" "}
                  · {relativeDays(a.warranty!.daysLeft)}
                </span>
              </span>
              <Chip className={cls}>
                {t(WARRANTY_SHORT[a.warranty!.status])}
              </Chip>
            </button>
          );
        };
        return (
          <>
            {active.length > 0 && (
              <div className="hv-card divide-y divide-line">
                {active.map(row)}
              </div>
            )}
            {expired.length > 0 && (
              <>
                <Section title="Ended" />
                <div className="hv-card divide-y divide-line opacity-80">
                  {expired.map(row)}
                </div>
              </>
            )}
          </>
        );
      }}
    </QueryView>
  );
}

/* ---------- One asset ---------- */

function AssetSheet({ id, onClose }: { id?: string; onClose: () => void }) {
  const { today, tz } = useToday();
  const asset = useAssetsDetail(id);
  const form = useAssetsForm();
  const remove = useAssetsDelete();
  const addService = useAssetsServiceAdd();
  const removeService = useAssetsServiceDelete();
  const accounts = useAccountsAll();
  const categories = useCategoriesAll();
  const ed = useEditor<Asset>();
  const svc = useEditor<Asset>();
  const a = asset.data;
  const kindLabel = (k: string) =>
    SERVICE_KINDS.find((x) => x.value === k)?.label ?? k;

  return (
    <>
      <Sheet
        open={!!id && !ed.open && !svc.open}
        onClose={onClose}
        title={a?.name ?? t("Asset")}
      >
        {!a ? (
          <p className="py-6 text-center text-sm text-slate">{t("Loading…")}</p>
        ) : (
          <>
            <div className="flex items-start gap-4">
              <QrLabel code={a.code} size={88} />
              <div className="min-w-0 flex-1 text-sm">
                <Chip className={tone.outline}>{a.code}</Chip>
                <p className="mt-2 text-slate">
                  {[a.brandModel, t(CATEGORIES[a.category][0]), a.location]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <p className="mt-1">
                  Dibeli {formatDay(a.purchasedOn, true)}
                  {a.price && ` · ${formatMoney(a.price)}`}
                </p>
                {a.serialNumber && (
                  <p className="text-xs text-slate">SN {a.serialNumber}</p>
                )}
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <div className="hv-card p-3">
                <ShieldCheckIcon className="h-4 w-4 text-forest" />
                <p className="mt-1 text-xs font-bold">
                  {t(WARRANTY_TONE[a.warranty?.status ?? "none"][0])}
                </p>
                {a.warranty?.endsOn && (
                  <p className="text-xs text-slate">
                    {t("until {date}", {
                      date: formatDay(a.warranty.endsOn, true),
                    })}
                  </p>
                )}
              </div>
              <div className="hv-card p-3">
                <WrenchIcon className="h-4 w-4 text-forest" />
                <p className="mt-1 text-xs font-bold">
                  {a.nextServiceOn
                    ? t("Service {date}", { date: formatDay(a.nextServiceOn) })
                    : t("No service schedule")}
                </p>
                <p className="text-xs text-slate">
                  {t("{n} services", { n: a.serviceCount })} ·{" "}
                  {formatMoney(a.serviceCost)}
                </p>
              </div>
            </div>
            {a.note && (
              <p className="mt-3 whitespace-pre-line text-sm">{a.note}</p>
            )}
            <div className="mt-4 flex gap-2">
              <ActionButton
                icon={PencilSimpleIcon}
                variant="ghost"
                onClick={() => ed.edit(a)}
                className="flex-1"
              >
                {t("Edit")}
              </ActionButton>
              <ActionButton
                icon={WrenchIcon}
                onClick={() => svc.edit(a)}
                className="flex-1"
              >
                {t("Log a service")}
              </ActionButton>
            </div>
            {a.services.length > 0 && (
              <>
                <p className="mb-2 mt-5 text-xs font-bold text-slate">
                  {t("Service history")}
                </p>
                <div className="hv-card divide-y divide-line">
                  {a.services.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center gap-3 p-3 text-sm"
                    >
                      <span className="min-w-0 flex-1">
                        <b className="block">{t(kindLabel(s.kind))}</b>
                        <span className="text-xs text-slate">
                          {formatDay(s.servicedOn, true)}
                          {s.provider && ` · ${s.provider}`}
                        </span>
                      </span>
                      {s.cost && <b>{formatMoney(s.cost)}</b>}
                      <button
                        type="button"
                        onClick={() =>
                          removeService({ id: a.id, serviceId: s.id })
                        }
                        className="tap text-xs font-bold text-terra"
                      >
                        {t("Delete")}
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </Sheet>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title="Edit asset"
        fields={assetFields}
        initial={ed.item ?? {}}
        onSubmit={(v) => form.update(ed.item!.id)(toAssetBody(v))}
        onDelete={
          ed.item ? () => remove(ed.item!.id)().then(onClose) : undefined
        }
      />
      <FormSheet
        open={svc.open}
        onClose={svc.close}
        title={t("Service: {name}", { name: svc.item?.name ?? "" })}
        fields={serviceFields(
          (accounts.data ?? [])
            .filter((x) => !x.isArchived)
            .map((x) => ({ value: x.id, label: x.name })),
          (categories.data ?? [])
            .filter((c) => c.type === "expense")
            .map((c) => ({ value: c.id, label: c.name })),
        )}
        initial={{ kind: "routine", servicedOn: today, recordExpense: false }}
        onSubmit={(v) =>
          addService({ id: svc.item!.id, body: { ...toAssetBody(v), tz } })
        }
      />
    </>
  );
}

/* ---------- QR labels ---------- */

export function QrLabel({
  code,
  size,
}: {
  code: string;
  size: number | string;
}) {
  const [qr, setQr] = useState<{ d: string; size: number } | null>(null);
  // labelUrl needs window.location, so the code is built after mount.
  useEffect(() => {
    let alive = true;
    queueMicrotask(() => alive && setQr(qrSvgPath(labelUrl(code))));
    return () => {
      alive = false;
    };
  }, [code]);
  return (
    <svg
      viewBox={`0 0 ${qr?.size ?? 25} ${qr?.size ?? 25}`}
      width={size}
      height={size}
      className="flex-none rounded-lg bg-white"
      role="img"
      aria-label={`QR ${code}`}
    >
      {qr && <path d={qr.d} fill="#1E2420" />}
    </svg>
  );
}

const LABEL_SIZES = {
  s: ["Small", "34mm", "18mm", "15mm"],
  m: ["Medium", "50mm", "30mm", "24mm"],
  l: ["Large", "70mm", "45mm", "36mm"],
} as const;

function LabelsTab() {
  const assets = useAssetsAll();
  const [skip, setSkip] = useState<Record<string, boolean>>({});
  const [size, setSize] = useState<keyof typeof LABEL_SIZES>("m");
  const [w, h, qr] = LABEL_SIZES[size].slice(1) as [string, string, string];
  return (
    <QueryView
      query={assets}
      isEmpty={(d) => !d.items.length}
      empty="Add an asset first to print QR labels."
    >
      {(d) => {
        const chosen = d.items.filter((a) => !skip[a.id]);
        return (
          <>
            <style>{`@media print{body *{visibility:hidden!important}#hv-labels,#hv-labels *{visibility:visible!important}#hv-labels{position:absolute;left:0;top:0;display:flex!important}}`}</style>
            <div className="hv-card p-4">
              <p className="text-sm">
                {t(
                  "Stick the label on the item. Scan it with a phone camera to open its details in Haven.",
                )}
              </p>
              <div className="mt-3 flex gap-2">
                {(Object.keys(LABEL_SIZES) as (keyof typeof LABEL_SIZES)[]).map(
                  (k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setSize(k)}
                      className={`tap rounded-full border px-3.5 py-1.5 text-xs font-bold ${size === k ? "border-forest bg-forest text-white" : "border-line bg-surf text-slate"}`}
                    >
                      {t(LABEL_SIZES[k][0])}
                    </button>
                  ),
                )}
              </div>
              <ActionButton
                icon={PrinterIcon}
                block
                disabled={!chosen.length}
                onClick={() => window.print()}
                className="mt-3"
              >
                {t("Print {n} labels", { n: chosen.length })}
              </ActionButton>
            </div>
            <div className="hv-card mt-3 divide-y divide-line">
              {d.items.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setSkip({ ...skip, [a.id]: !skip[a.id] })}
                  className="tap flex w-full items-center gap-3 p-3 text-left"
                >
                  <Check on={!skip[a.id]} />
                  <QrCodeIcon className="h-5 w-5 text-slate" />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                    {a.name}
                  </span>
                  <Chip className={tone.outline}>{a.code}</Chip>
                </button>
              ))}
            </div>
            <div id="hv-labels" className="hidden flex-wrap gap-[3mm] p-[4mm]">
              {chosen.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center gap-[2mm] rounded-[2mm] border border-black p-[1.5mm]"
                  style={{ width: w, height: h }}
                >
                  <span style={{ width: qr, height: qr }} className="flex-none">
                    <QrLabel code={a.code} size="100%" />
                  </span>
                  <span className="min-w-0 text-[8pt] leading-tight text-black">
                    <b className="block">{a.code}</b>
                    <span className="line-clamp-2">{a.name}</span>
                  </span>
                </div>
              ))}
            </div>
          </>
        );
      }}
    </QueryView>
  );
}
