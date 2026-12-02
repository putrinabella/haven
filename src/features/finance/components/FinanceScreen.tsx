"use client";
import { useMemberOptions } from "@/features/household/api";
import { SubTabs, useSubTab } from "@/shared/layout/SubTabs";
import {
  useAccounts,
  useCategories,
  usePockets,
  useRecurringRun,
} from "../api";
import type { Lookups } from "./forms";
import { BillsTab } from "./BillsTab";
import { ChoresTab } from "./ChoresTab";
import { MoneyTab } from "./MoneyTab";
import { OverviewTab, PocketsTab } from "./OverviewTab";
import { RecurringTab } from "./RecurringTab";
import { SavingsTab } from "./SavingsTab";
import { TransactionsTab } from "./TransactionsTab";

/** Accounts, pockets, categories and members: the option lists most finance sheets need. */
export function useLookups(): Lookups {
  const { data: accounts = [] } = useAccounts();
  const { data: pockets = [] } = usePockets();
  const { data: categories = [] } = useCategories();
  const { options: members } = useMemberOptions();
  return { accounts, pockets, categories, members };
}

export function FinanceScreen() {
  const [tab] = useSubTab("/finance");
  useRecurringRun();
  return (
    <div className="fade-in">
      <SubTabs section="/finance" />
      {tab === "overview" && <OverviewTab />}
      {tab === "pockets" && <PocketsTab />}
      {tab === "tx" && <TransactionsTab />}
      {tab === "savings" && <SavingsTab />}
      {tab === "bills" && <BillsTab />}
      {tab === "auto" && <RecurringTab />}
      {tab === "money" && <MoneyTab />}
      {tab === "chores" && <ChoresTab />}
    </div>
  );
}
