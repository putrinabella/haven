"use client";
import { useState } from "react";
import Link from "next/link";
import {
  BasketIcon,
  BellIcon,
  CalendarBlankIcon,
  CaretRightIcon,
  CheckCircleIcon,
  ForkKnifeIcon,
  GearIcon,
  HeartIcon,
  ListChecksIcon,
  NotePencilIcon,
  ReceiptIcon,
  SparkleIcon,
  TelevisionIcon,
  WalletIcon,
  type Icon,
} from "@phosphor-icons/react";
import { useReminders } from "@/shared/hooks/use-session";
import { RemindersSheet } from "@/shared/layout/RemindersSheet";

type Hub = [
  title: string,
  Icon: Icon,
  href: string,
  sub: string,
  bg: string,
  fg: string,
  wide?: boolean,
];

const SECTIONS: [string, Hub[]][] = [
  [
    "Perawatan dan makan",
    [
      [
        "Beauty",
        SparkleIcon,
        "/beauty",
        "Stok, botol terbuka, wishlist",
        "var(--color-blush)",
        "var(--color-terra)",
      ],
      [
        "Food",
        ForkKnifeIcon,
        "/food",
        "Log, resep, pantry, meal plan",
        "var(--color-butter)",
        "var(--color-gold-ink)",
      ],
    ],
  ],
  [
    "Rumah tangga",
    [
      [
        "To-Do",
        ListChecksIcon,
        "/life",
        "Tugas berdua",
        "var(--color-mint)",
        "var(--color-forest)",
      ],
      [
        "Buy List",
        BasketIcon,
        "/life?tab=buy",
        "Daftar belanja",
        "var(--color-mint)",
        "var(--color-forest)",
      ],
      [
        "Events",
        CalendarBlankIcon,
        "/life?tab=events",
        "Agenda dan anniversary",
        "var(--color-butter)",
        "var(--color-gold-ink)",
      ],
      [
        "Notes",
        NotePencilIcon,
        "/life?tab=notes",
        "Catatan bersama",
        "var(--color-mist)",
        "var(--color-slate)",
      ],
      [
        "Aset dan elektronik",
        TelevisionIcon,
        "/assets",
        "Label QR, servis dan garansi",
        "var(--color-mist)",
        "var(--color-slate)",
        true,
      ],
      [
        "Memories",
        HeartIcon,
        "/life?tab=mem",
        "Kenangan berdua",
        "var(--color-blush)",
        "var(--color-terra)",
        true,
      ],
    ],
  ],
  [
    "Uang dan adil berdua",
    [
      [
        "Tagihan rutin",
        ReceiptIcon,
        "/finance?tab=bills",
        "Jatuh tempo dan pembayaran",
        "var(--color-blush)",
        "var(--color-terra)",
      ],
      [
        "Uang rumah dan uang saku",
        WalletIcon,
        "/finance?tab=money",
        "Pemasukan dan anggaran",
        "var(--color-mint)",
        "var(--color-forest)",
      ],
      [
        "Tugas rumah",
        CheckCircleIcon,
        "/finance?tab=chores",
        "Giliran dan beban",
        "var(--color-mist)",
        "var(--color-slate)",
        true,
      ],
    ],
  ],
];

function HubCard([title, I, href, sub, bg, fg, wide]: Hub) {
  return (
    <Link
      key={title}
      href={href}
      className={`tap hv-card p-4 text-left ${wide ? "col-span-2 flex items-center gap-3" : ""}`}
    >
      <span
        className="grid h-11 w-11 flex-none place-items-center rounded-2xl"
        style={{ background: bg, color: fg }}
      >
        <I className="h-6 w-6" />
      </span>
      <span className={wide ? "" : "mt-3 block"}>
        <b className="block text-sm">{title}</b>
        <span className="text-xs text-slate">{sub}</span>
      </span>
    </Link>
  );
}

export function MoreScreen() {
  const [open, setOpen] = useState(false);
  const { data: reminders } = useReminders();
  return (
    <div className="fade-in">
      <Link
        href="/settings"
        className="tap hv-card flex w-full items-center gap-3 p-4 text-left"
      >
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-sage/50 text-forest">
          <GearIcon className="h-6 w-6" />
        </span>
        <span className="flex-1">
          <b className="block text-sm">Pengaturan</b>
          <span className="text-xs text-slate">
            Notifikasi, pasang aplikasi, rumah tangga, akun
          </span>
        </span>
        <CaretRightIcon className="h-4 w-4 text-slate" />
      </Link>
      <div className="md:grid md:grid-cols-2 md:gap-x-6 xl:grid-cols-3">
        {SECTIONS.map(([title, hubs]) => (
          <section key={title}>
            <h3 className="mt-6 mb-2.5 text-[15px] font-extrabold">{title}</h3>
            <div className="grid grid-cols-2 gap-3">{hubs.map(HubCard)}</div>
          </section>
        ))}
        <section>
          <h3 className="mt-6 mb-2.5 text-[15px] font-extrabold">Pengingat</h3>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="tap hv-card flex w-full items-center gap-3 p-4 text-left"
          >
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-sage/50 text-forest">
              <BellIcon className="h-6 w-6" />
            </span>
            <span className="flex-1">
              <b className="block text-sm">Pusat pengingat</b>
              <span className="text-xs text-slate">
                {reminders?.length ?? 0} pengingat aktif
              </span>
            </span>
            <CaretRightIcon className="h-4 w-4 text-slate" />
          </button>
        </section>
      </div>
      <RemindersSheet open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
