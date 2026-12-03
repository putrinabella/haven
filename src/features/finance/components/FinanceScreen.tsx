"use client";
import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { t } from "@/shared/i18n";
import { useMemberOptions } from "@/features/household/members/hooks/useMemberOptions";
import { SubTabs, useSubTab } from "@/shared/layout/SubTabs";
import { TabBoundary } from "@/shared/ui/TabBoundary";
import { useAccountsAll } from "../accounts/hooks/useAccountsAll";
import { useCategoriesAll } from "../categories/hooks/useCategoriesAll";
import { usePocketsAll } from "../pockets/hooks/usePocketsAll";
import { useRecurringRun } from "../recurring/hooks/useRecurringRun";
import type { Lookups } from "../constants/fields";
import { BillsTab } from "./BillsTab";
import { MoneyTab } from "./MoneyTab";
import { OverviewTab, PocketsTab } from "./OverviewTab";
import { RecurringTab } from "./RecurringTab";
import { SavingsTab } from "./SavingsTab";
import { TransactionsTab } from "./TransactionsTab";

/** Accounts, pockets, categories and members: the option lists most finance sheets need. */
export function useLookups(): Lookups {
  const { data: accounts = [] } = useAccountsAll();
  const { data: pockets = [] } = usePocketsAll();
  const { data: categories = [] } = useCategoriesAll();
  const { options: members } = useMemberOptions();
  return { accounts, pockets, categories, members };
}

/** A second list inside a tab, under its own heading. */
function Part({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-base font-extrabold">{t(title)}</h2>
      {children}
    </section>
  );
}

export function FinanceScreen() {
  const [tab] = useSubTab("/finance");
  const raw = useSearchParams().get("tab");
  const router = useRouter();
  useRecurringRun();
  // Chores moved to Life; old links and notifications still point here.
  useEffect(() => {
    if (raw === "chores") router.replace("/life?tab=chores");
  }, [raw, router]);

  return (
    <div className="fade-in">
      <SubTabs section="/finance" />
      <TabBoundary key={tab}>
        {tab === "overview" && <OverviewTab />}
        {tab === "tx" && <TransactionsTab />}
        {tab === "pockets" && (
          <>
            <PocketsTab />
            <Part title="Savings goals">
              <SavingsTab />
            </Part>
          </>
        )}
        {tab === "bills" && (
          <>
            <BillsTab />
            <Part title="Recurring transactions">
              <RecurringTab />
            </Part>
          </>
        )}
        {tab === "money" && <MoneyTab />}
      </TabBoundary>
    </div>
  );
}
