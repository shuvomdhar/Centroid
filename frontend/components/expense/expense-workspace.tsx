"use client";

import { useState } from "react";
import {
  CurrencyPicker,
  ExpensePanel,
  IncomePanel,
  OverviewPanel,
  ReportsPanel,
} from "@/components/expense/expense-panels";
import { Button } from "@/components/ui/button";
import { useExpenseCurrency } from "@/lib/expense-utils";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "income", label: "Income" },
  { id: "expenses", label: "Expenses" },
  { id: "reports", label: "Reports" },
] as const;

type Tab = (typeof TABS)[number]["id"];

/** The Expense Tracker is one built-in feature area with four sections. */
export function ExpenseWorkspace() {
  const [tab, setTab] = useState<Tab>("overview");
  const currency = useExpenseCurrency();

  return (
    <div className="flex flex-col gap-6">
      <div
        role="tablist"
        aria-label="Expense Tracker sections"
        className="inline-flex max-w-full self-start flex-wrap rounded-lg border border-outline-variant bg-surface-container-lowest p-1"
      >
        {TABS.map((item) => (
          <Button
            key={item.id}
            type="button"
            role="tab"
            id={`expense-tab-${item.id}`}
            aria-controls={`expense-panel-${item.id}`}
            aria-selected={tab === item.id}
            size="sm"
            variant={tab === item.id ? "default" : "ghost"}
            className="h-7 px-3"
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </Button>
        ))}
      </div>

      <CurrencyPicker currency={currency} />

      <div
        role="tabpanel"
        id={`expense-panel-${tab}`}
        aria-labelledby={`expense-tab-${tab}`}
      >
        {tab === "overview" ? (
          <OverviewPanel currency={currency} />
        ) : tab === "income" ? (
          <IncomePanel currency={currency} />
        ) : tab === "expenses" ? (
          <ExpensePanel currency={currency} />
        ) : (
          <ReportsPanel currency={currency} />
        )}
      </div>
    </div>
  );
}
