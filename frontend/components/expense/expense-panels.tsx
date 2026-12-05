"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Download,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AnnualBars,
  CashflowChart,
  CategoryDonut,
  DailyOutflow,
  MonthBars,
} from "@/components/expense/charts";
import {
  ExpenseDialog,
  IncomeDialog,
  MetricCard,
  SectionCard,
} from "@/components/expense/expense-ui";
import { ApiError } from "@/lib/api/client";
import {
  deleteExpense,
  deleteIncome,
  downloadStatement,
  getOverview,
  getReport,
  listExpenses,
  listIncomes,
} from "@/lib/api/expenses";
import type {
  ExpenseDTO,
  ExpenseOverview,
  ExpenseReport,
  IncomeDTO,
} from "@/lib/api/types";
import {
  CURRENCIES,
  currentMonth,
  monthLabel,
  monthOptions,
  todayIso,
  yearOptions,
  type ExpenseCurrency,
} from "@/lib/expense-utils";
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
} from "@/lib/constants-expense";

function errorText(caught: unknown, fallback: string) {
  return caught instanceof ApiError ? caught.message : fallback;
}

function MonthPicker({
  value,
  onChange,
  allowAll = false,
}: {
  value: string;
  onChange: (value: string) => void;
  allowAll?: boolean;
}) {
  return (
    <select
      aria-label="Month"
      value={value}
      className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
      onChange={(event) => onChange(event.target.value)}
    >
      {allowAll && <option value="">All time</option>}
      {monthOptions().map((month) => (
        <option key={month} value={month}>
          {monthLabel(month)}
        </option>
      ))}
    </select>
  );
}

export function OverviewPanel({ currency }: { currency: ExpenseCurrency }) {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [data, setData] = useState<ExpenseOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<
    | { kind: "income"; item: IncomeDTO | null }
    | { kind: "expense"; item: ExpenseDTO | null }
    | null
  >(null);

  const reload = useCallback(() => {
    getOverview(month)
      .then(setData)
      .catch((caught) => setError(errorText(caught, "Unable to load the overview.")))
      .finally(() => setLoading(false));
  }, [month]);

  useEffect(() => {
    reload();
  }, [reload]);

  const recent = useMemo(() => {
    const rows = [
      ...(data?.recentExpenses ?? []).map((item) => ({ ...item, kind: "expense" as const })),
      ...(data?.recentIncomes ?? []).map((item) => ({ ...item, kind: "income" as const })),
    ];
    return rows
      .sort((a, b) => {
        const aDate = "spentOn" in a ? a.spentOn : a.month;
        const bDate = "spentOn" in b ? b.spentOn : b.month;
        return bDate.localeCompare(aDate);
      })
      .slice(0, 7);
  }, [data]);

  return (
    <section className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="type-headline-lg">Overview</h1>
          <p className="type-body-md text-muted-foreground">
            A clear view of your cash flow for {monthLabel(month)}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <MonthPicker value={month} onChange={setMonth} />
          <Button type="button" variant="outline" onClick={() => { setLoading(true); reload(); }}>
            <RefreshCw aria-hidden="true" />
            Refresh
          </Button>
          <Button type="button" variant="outline" onClick={() => setDialog({ kind: "income", item: null })}>
            <Plus aria-hidden="true" />
            Add income
          </Button>
          <Button type="button" onClick={() => setDialog({ kind: "expense", item: null })}>
            <Plus aria-hidden="true" />
            Add expense
          </Button>
        </div>
      </header>

      {error && <p className="type-body-sm text-destructive" role="alert">{error}</p>}

      {loading && !data ? (
        <Skeleton className="h-80 w-full rounded-xl" />
      ) : data ? (
        <>
          <div className="grid gap-3 md:grid-cols-3">
            <MetricCard label="Income" value={currency.format(data.income)} hint={`${data.incomeCount} streams`} />
            <MetricCard label="Expenses" value={currency.format(data.expense)} hint={`${data.expenseCount} transactions`} />
            <MetricCard label="Savings rate" value={`${data.savingsRate}%`} hint={currency.format(data.balance)} />
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <SectionCard title="Cash flow" description="Income versus expenses over the year">
              <CashflowChart series={data.series} format={currency.format} />
            </SectionCard>
            <SectionCard title="Spending mix" description="Where this month's money went">
              <CategoryDonut data={data.expenseCategories} format={currency.format} />
            </SectionCard>
          </div>

          <SectionCard title="Recent activity" description="Newest incomes and expenses">
            {recent.length === 0 ? (
              <p className="type-body-sm text-muted-foreground">Nothing recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="border-b border-border">
                    <tr>
                      <th className="type-label-md py-2">Description</th>
                      <th className="type-label-md py-2">Date</th>
                      <th className="type-label-md py-2">Type</th>
                      <th className="type-label-md py-2 text-right">Amount</th>
                      <th className="type-label-md py-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((row) => (
                      <tr key={`${row.kind}-${row.id}`} className="border-b border-border last:border-0">
                        <td className="type-body-md py-2 capitalize">
                          {"title" in row ? row.title : row.source}
                        </td>
                        <td className="type-body-sm py-2">
                          {"spentOn" in row ? row.spentOn : row.month}
                        </td>
                        <td className="type-body-sm py-2 capitalize">{row.kind}</td>
                        <td className="type-body-md py-2 text-right">
                          {row.kind === "expense" ? "−" : "+"}
                          {currency.format(row.amount)}
                        </td>
                        <td className="py-2 text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Edit ${
                              "title" in row ? row.title : row.source
                            }`}
                            onClick={() =>
                              setDialog(
                                row.kind === "expense"
                                  ? { kind: "expense", item: row }
                                  : { kind: "income", item: row }
                              )
                            }
                          >
                            <Pencil aria-hidden="true" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>

          <SectionCard title="Income streams" description="Where this month's inflow comes from">
            {data.incomeCategories.length === 0 ? (
              <p className="type-body-sm text-muted-foreground">No income recorded.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {data.incomeCategories.slice(0, 5).map((entry) => (
                  <li key={entry.category} className="flex items-center justify-between gap-3">
                    <span className="type-body-md capitalize">{entry.category}</span>
                    <span className="type-body-sm">
                      {currency.format(entry.total)} ·{" "}
                      {data.income > 0 ? Math.round((entry.total / data.income) * 100) : 0}%
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </>
      ) : null}

      {dialog?.kind === "income" && (
        <IncomeDialog
          month={month}
          item={dialog.item}
          currency={currency}
          onClose={() => setDialog(null)}
          onSaved={() => { setDialog(null); setLoading(true); reload(); }}
        />
      )}
      {dialog?.kind === "expense" && (
        <ExpenseDialog
          month={month}
          item={dialog.item}
          currency={currency}
          onClose={() => setDialog(null)}
          onSaved={() => { setDialog(null); setLoading(true); reload(); }}
        />
      )}
    </section>
  );
}

export function IncomePanel({ currency }: { currency: ExpenseCurrency }) {
  const [month, setMonth] = useState("");
  const [items, setItems] = useState<IncomeDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<IncomeDTO | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState<IncomeDTO | null>(null);
  const [overview, setOverview] = useState<ExpenseOverview | null>(null);

  const reload = useCallback(() => {
    void Promise.all([
      listIncomes({ month, pageSize: 100, status: "active" }),
      getOverview(month),
    ])
      .then(([list, summary]) => {
        setItems(list.items);
        setOverview(summary);
        setError(null);
      })
      .catch((caught) => setError(errorText(caught, "Unable to load income.")))
      .finally(() => setLoading(false));
  }, [month]);

  useEffect(() => {
    reload();
  }, [reload]);

  const total = items.reduce((sum, item) => sum + item.amount, 0);
  const largest = items.reduce((best, item) => Math.max(best, item.amount), 0);

  const remove = async () => {
    if (!deleting) return;
    try {
      await deleteIncome(deleting.id);
      setDeleting(null);
      setLoading(true);
      reload();
    } catch (caught) {
      setError(errorText(caught, "Unable to delete income."));
    }
  };

  return (
    <section className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="type-headline-lg">Income &amp; Cashflow</h1>
          <p className="type-body-md text-muted-foreground">
            Every income stream for {monthLabel(month)}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <MonthPicker value={month} onChange={setMonth} allowAll />
          <Button type="button" onClick={() => { setEditing(null); setDialogOpen(true); }}>
            <Plus aria-hidden="true" />
            Add income
          </Button>
        </div>
      </header>

      {error && <p className="type-body-sm text-destructive" role="alert">{error}</p>}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Total inflow" value={currency.format(total)} />
        <MetricCard label="Streams" value={String(items.length)} />
        <MetricCard label="Largest stream" value={currency.format(largest)} />
        <MetricCard label="Average stream" value={currency.format(items.length ? total / items.length : 0)} />
      </div>

      <SectionCard title="Income vs expenses" description="Monthly cash flow for the year">
        <MonthBars series={overview?.series ?? []} format={currency.format} />
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <SectionCard title="Income ledger" description="Editing or deleting only affects your own rows">
          {loading ? (
            <Skeleton className="h-40 w-full" />
          ) : items.length === 0 ? (
            <div className="flex flex-col items-start gap-2">
              <p className="type-body-sm text-muted-foreground">
                {month ? "No income for this month." : "No income recorded yet."}
              </p>
              <Button type="button" size="sm" onClick={() => { setEditing(null); setDialogOpen(true); }}>
                <Plus aria-hidden="true" />
                Add income
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="border-b border-border">
                  <tr>
                    <th className="type-label-md py-2">Source</th>
                    <th className="type-label-md py-2">Category</th>
                    <th className="type-label-md py-2 text-right">Amount</th>
                    <th className="type-label-md py-2" />
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id} className="border-b border-border last:border-0">
                      <td className="type-body-md py-2">{item.source}</td>
                      <td className="type-body-sm py-2 capitalize">{item.category}</td>
                      <td className="type-body-md py-2 text-right">{currency.format(item.amount)}</td>
                      <td className="py-2 text-right">
                        <Button type="button" variant="ghost" size="icon-sm" aria-label={`Edit ${item.source}`}
                          onClick={() => { setEditing(item); setDialogOpen(true); }}>
                          <Pencil aria-hidden="true" />
                        </Button>
                        <Button type="button" variant="ghost" size="icon-sm" className="text-destructive"
                          aria-label={`Delete ${item.source}`} onClick={() => setDeleting(item)}>
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>

        <SectionCard title="Revenue composition" description="Income by category">
          <CategoryDonut
            data={overview?.incomeCategories ?? []}
            format={currency.format}
            title="inflow"
          />
        </SectionCard>
      </div>

      {dialogOpen && (
        <IncomeDialog
          month={month || currentMonth()}
          item={editing}
          currency={currency}
          onClose={() => setDialogOpen(false)}
          onSaved={() => { setDialogOpen(false); setLoading(true); reload(); }}
        />
      )}
      {deleting && (
        <AlertDialog open onOpenChange={(next) => !next && setDeleting(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this income?</AlertDialogTitle>
              <AlertDialogDescription>
                “{deleting.source}” will be removed from your income.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={(event) => { event.preventDefault(); void remove(); }}>
                Delete income
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </section>
  );
}

type SortKey = "date" | "amount" | "title";

export function ExpensePanel({ currency }: { currency: ExpenseCurrency }) {
  const [month, setMonth] = useState("");
  const [items, setItems] = useState<ExpenseDTO[]>([]);
  const [overview, setOverview] = useState<ExpenseOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState("all");
  const [payment, setPayment] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState(`${"date" as SortKey}:desc`);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [editing, setEditing] = useState<ExpenseDTO | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState<ExpenseDTO | null>(null);

  const reload = useCallback(() => {
    void Promise.all([
      listExpenses({ month, pageSize: 100, status: "active" }),
      getOverview(month),
    ])
      .then(([data, summary]) => {
        setItems(data.items);
        setOverview(summary);
        setError(null);
      })
      .catch((caught) => setError(errorText(caught, "Unable to load expenses.")))
      .finally(() => setLoading(false));
  }, [month]);

  useEffect(() => {
    reload();
  }, [reload]);

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    const [key, direction] = sort.split(":") as [SortKey, string];
    const filtered = items.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (payment !== "all" && item.paymentMethod !== payment) return false;
      if (!query) return true;
      return (
        item.title.toLowerCase().includes(query) ||
        (item.note ?? "").toLowerCase().includes(query)
      );
    });
    return filtered.sort((a, b) => {
      let result = 0;
      if (key === "amount") result = a.amount - b.amount;
      else if (key === "title") result = a.title.localeCompare(b.title);
      else result = a.spentOn.localeCompare(b.spentOn);
      return direction === "asc" ? result : -result;
    });
  }, [items, category, payment, search, sort]);

  const pageRows = visible.slice((page - 1) * pageSize, page * pageSize);
  const total = visible.reduce((sum, item) => sum + item.amount, 0);
  const paymentCounts = PAYMENT_METHODS.map((method) => ({
    method,
    total: visible.filter((item) => item.paymentMethod === method).reduce((sum, item) => sum + item.amount, 0),
  }));

  const exportCsv = () => {
    const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
    const rows = [
      ["Date", "Description", "Category", "Payment method", "Note", `Amount (${currency.currency})`],
      ...visible.map((item) => [
        item.spentOn,
        item.title,
        item.category,
        item.paymentMethod,
        item.note ?? "",
        currency.fromUsd(item.amount).toFixed(2),
      ]),
    ];
    const csv = `\uFEFF${rows.map((row) => row.map(escape).join(",")).join("\r\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `centroid-expenses-${month}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const remove = async () => {
    if (!deleting) return;
    try {
      await deleteExpense(deleting.id);
      setDeleting(null);
      setLoading(true);
      reload();
    } catch (caught) {
      setError(errorText(caught, "Unable to delete the expense."));
    }
  };

  return (
    <section className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="type-headline-lg">Expenses &amp; Logs</h1>
          <p className="type-body-md text-muted-foreground">All of your recorded spending.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <MonthPicker value={month} onChange={setMonth} allowAll />
          <Button type="button" variant="outline" onClick={exportCsv}>
            <Download aria-hidden="true" />
            Export CSV
          </Button>
          <Button type="button" onClick={() => { setEditing(null); setDialogOpen(true); }}>
            <Plus aria-hidden="true" />
            Add expense
          </Button>
        </div>
      </header>

      {error && <p className="type-body-sm text-destructive" role="alert">{error}</p>}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Total outflow" value={currency.format(total)} />
        <MetricCard label="Transactions" value={String(visible.length)} />
        <MetricCard
          label="Average ticket"
          value={currency.format(visible.length ? total / visible.length : 0)}
        />
        <MetricCard
          label="Top category"
          value={
            Object.entries(
              visible.reduce<Record<string, number>>((acc, item) => {
                acc[item.category] = (acc[item.category] ?? 0) + item.amount;
                return acc;
              }, {})
            ).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—"
          }
        />
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input type="search" value={search} aria-label="Search expenses" placeholder="Search expenses…"
            className="pl-9" onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
        </div>
        <select aria-label="Category filter" value={category}
          className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
          onChange={(event) => { setCategory(event.target.value); setPage(1); }}>
          <option value="all">All categories</option>
          {EXPENSE_CATEGORIES.map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
        <select aria-label="Payment filter" value={payment}
          className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
          onChange={(event) => { setPayment(event.target.value); setPage(1); }}>
          <option value="all">All payment methods</option>
          {PAYMENT_METHODS.map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
        <select aria-label="Sort expenses" value={sort}
          className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
          onChange={(event) => { setSort(event.target.value); setPage(1); }}>
          <option value="date:desc">Newest first</option>
          <option value="date:asc">Oldest first</option>
          <option value="amount:desc">Highest amount</option>
          <option value="amount:asc">Lowest amount</option>
          <option value="title:asc">Title A–Z</option>
        </select>
      </div>

      <SectionCard title="Income vs expenses" description="Monthly cash flow for the year">
        <MonthBars series={overview?.series ?? []} format={currency.format} />
      </SectionCard>

      <SectionCard title="Ledger health" description="A quick read on this month's spending">
        <div className="grid gap-3 sm:grid-cols-3">
          <MetricCard label="Top payment method" value={paymentCounts.slice().sort((a, b) => b.total - a.total)[0]?.method ?? "—"} />
          <MetricCard label="Largest share" value={visible.length ? currency.format(Math.max(...visible.map((item) => item.amount))) : currency.format(0)} />
          <MetricCard label="Spent so far" value={currency.format(total)} hint={`${new Date().getUTCDate()} days elapsed`} />
        </div>
      </SectionCard>

      <SectionCard title="Entries" description="Sorted and filtered from your expense ledger">
        {loading ? (
          <Skeleton className="h-48 w-full" />
        ) : pageRows.length === 0 ? (
          <div className="flex flex-col items-start gap-2">
            <p className="type-body-sm text-muted-foreground">
              {items.length === 0
                ? "No expenses recorded yet."
                : "No expenses match these filters."}
            </p>
            {items.length === 0 && (
              <Button type="button" size="sm" onClick={() => { setEditing(null); setDialogOpen(true); }}>
                <Plus aria-hidden="true" />
                Add expense
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="border-b border-border">
                <tr>
                  <th className="type-label-md py-2">Date</th>
                  <th className="type-label-md py-2">Description</th>
                  <th className="type-label-md py-2">Category</th>
                  <th className="type-label-md py-2">Payment</th>
                  <th className="type-label-md py-2 text-right">Amount</th>
                  <th className="type-label-md py-2" />
                </tr>
              </thead>
              <tbody>
                {pageRows.map((item) => (
                  <tr key={item.id} className="border-b border-border last:border-0">
                    <td className="type-body-sm py-2">{item.spentOn}</td>
                    <td className="type-body-md py-2">
                      {item.title}
                      {item.note && <span className="type-body-sm block text-muted-foreground">{item.note}</span>}
                    </td>
                    <td className="type-body-sm py-2 capitalize">{item.category}</td>
                    <td className="type-body-sm py-2 capitalize">{item.paymentMethod}</td>
                    <td className="type-body-md py-2 text-right">{currency.format(item.amount)}</td>
                    <td className="py-2 text-right">
                      <Button type="button" variant="ghost" size="icon-sm" aria-label={`Edit ${item.title}`}
                        onClick={() => { setEditing(item); setDialogOpen(true); }}>
                        <Pencil aria-hidden="true" />
                      </Button>
                      <Button type="button" variant="ghost" size="icon-sm" className="text-destructive"
                        aria-label={`Delete ${item.title}`} onClick={() => setDeleting(item)}>
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <p className="type-mono-sm text-muted-foreground">
            {visible.length ? `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, visible.length)} of ${visible.length}` : "0 entries"}
          </p>
          <div className="flex items-center gap-2">
            <select aria-label="Rows per page" value={pageSize}
              className="h-8 rounded-lg border border-input bg-background px-2 text-sm"
              onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}>
              {[8, 12, 24].map((size) => <option key={size} value={size}>{size} rows</option>)}
            </select>
            <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
            <Button type="button" variant="outline" size="sm" disabled={page * pageSize >= visible.length} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </div>
      </SectionCard>

      {dialogOpen && (
        <ExpenseDialog
          month={month || currentMonth()}
          item={editing}
          currency={currency}
          onClose={() => setDialogOpen(false)}
          onSaved={() => { setDialogOpen(false); setLoading(true); reload(); }}
        />
      )}
      {deleting && (
        <AlertDialog open onOpenChange={(next) => !next && setDeleting(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this expense?</AlertDialogTitle>
              <AlertDialogDescription>
                “{deleting.title}” will be removed from your expenses.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={(event) => { event.preventDefault(); void remove(); }}>
                Delete expense
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </section>
  );
}

export function ReportsPanel({ currency }: { currency: ExpenseCurrency }) {
  const [year, setYear] = useState(() => new Date().getUTCFullYear());
  const [month, setMonth] = useState<string>("");
  const [mode, setMode] = useState<"year" | "month">("year");
  const [report, setReport] = useState<ExpenseReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const reload = useCallback(() => {
    getReport(year, mode === "month" ? month || monthOptions()[0] : undefined)
      .then(setReport)
      .catch((caught) => setError(errorText(caught, "Unable to load the report.")))
      .finally(() => setLoading(false));
  }, [year, month, mode]);

  useEffect(() => {
    reload();
  }, [reload]);

  const activeMonth = mode === "month" ? month || monthOptions()[0] : undefined;

  const download = async () => {
    setDownloading(true);
    try {
      await downloadStatement(year, activeMonth, currency.currency);
    } catch (caught) {
      setError(errorText(caught, "Unable to download the statement."));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="type-headline-lg">Analytics &amp; Trends</h1>
          <p className="type-body-md text-muted-foreground">Year and month reports for your ledger.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Report mode" value={mode}
            className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
            onChange={(event) => { setMode(event.target.value as "year" | "month"); setLoading(true); }}>
            <option value="year">Yearly</option>
            <option value="month">Monthly</option>
          </select>
          <select aria-label="Report year" value={year}
            className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
            onChange={(event) => { setYear(Number(event.target.value)); setLoading(true); }}>
            {yearOptions().map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
          {mode === "month" && (
            <select aria-label="Report month" value={activeMonth}
              className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
              onChange={(event) => { setMonth(event.target.value); setLoading(true); }}>
              {monthOptions().map((value) => (
                <option key={value} value={value}>{monthLabel(value)}</option>
              ))}
            </select>
          )}
          <Button type="button" variant="outline" disabled={downloading} onClick={() => void download()}>
            <Download aria-hidden="true" />
            {downloading ? "Preparing…" : "PDF statement"}
          </Button>
        </div>
      </header>

      {error && <p className="type-body-sm text-destructive" role="alert">{error}</p>}
      {loading && !report ? <Skeleton className="h-80 w-full rounded-xl" /> : report ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard label="Income" value={currency.format(report.totals.income)} />
            <MetricCard label="Expenses" value={currency.format(report.totals.expense)} />
            <MetricCard label="Balance" value={currency.format(report.totals.balance)} />
            <MetricCard label="Savings rate" value={`${report.totals.savingsRate}%`} />
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <SectionCard title="Spending over time" description={mode === "month" ? "Daily outflow" : "Monthly expenses"}>
              {mode === "month" ? (
                <DailyOutflow days={report.days} format={currency.format} />
              ) : (
                <AnnualBars series={report.months} focusMonth={report.month ? Number(report.month.slice(5)) : undefined} format={currency.format} />
              )}
            </SectionCard>
            <SectionCard title="Category breakdown" description="Largest categories first">
              <CategoryDonut data={report.categories} format={currency.format} />
            </SectionCard>
          </div>

          <SectionCard title="Focus period" description="Highlights for the selected range">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <MetricCard label="Largest expense" value={report.insights.largestExpense ? currency.format(report.insights.largestExpense.amount) : "—"} hint={report.insights.largestExpense?.title} />
              <MetricCard label="Top merchant" value={report.insights.topMerchant?.title ?? "—"} hint={`${report.insights.topMerchant?.count ?? 0} entries`} />
              <MetricCard label="Average / active day" value={currency.format(report.insights.averagePerActiveDay)} hint={`${report.insights.activeDays} active days`} />
              <MetricCard label="Weekend average" value={currency.format(report.insights.weekendAverage)} hint={`Weekday ${currency.format(report.insights.weekdayAverage)}`} />
            </div>
          </SectionCard>

          {mode === "year" && (
            <SectionCard title="Income vs expenses" description="Monthly comparison">
              <MonthBars series={report.months} format={currency.format} />
            </SectionCard>
          )}
        </>
      ) : null}
    </section>
  );
}

export function CurrencyPicker({ currency }: { currency: ExpenseCurrency }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-outline-variant bg-surface-container-lowest p-3">
      <Label htmlFor="expense-currency">Display currency</Label>
      <select
        id="expense-currency"
        value={currency.currency}
        className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
        onChange={(event) => currency.setCurrency(event.target.value as typeof currency.currency)}
      >
        {CURRENCIES.map((code) => <option key={code} value={code}>{code}</option>)}
      </select>
      <span className="type-body-sm text-muted-foreground">
        {currency.refreshing ? "Refreshing rates…" : `1 USD = ${currency.rates[currency.currency]?.toFixed(4) ?? "1.0000"} ${currency.currency}`}
      </span>
      <Button type="button" variant="ghost" size="sm" onClick={() => void currency.refresh()}>
        <RefreshCw aria-hidden="true" />
        Refresh rates
      </Button>
      <span className="type-body-sm text-muted-foreground">
        Preview: {currency.format(1234.5)}
      </span>
    </div>
  );
}

export const EXPENSE_TODAY = todayIso;
