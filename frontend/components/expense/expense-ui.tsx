"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api/client";
import {
  createExpense,
  createIncome,
  updateExpense,
  updateIncome,
} from "@/lib/api/expenses";
import type {
  ExpenseCategory,
  ExpenseDTO,
  IncomeCategory,
  IncomeDTO,
} from "@/lib/api/types";
import { CURRENCIES, type ExpenseCurrency } from "@/lib/expense-utils";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from "@/lib/constants-expense";

export function MetricCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
      <span className="type-label-md text-muted-foreground">{label}</span>
      <span className="type-headline-lg break-words">{value}</span>
      {hint && <span className="type-body-sm text-muted-foreground">{hint}</span>}
    </div>
  );
}

export function SectionCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
      <div>
        <h2 className="type-title-lg">{title}</h2>
        {description && (
          <p className="type-body-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {children}
    </section>
  );
}

function message(caught: unknown) {
  return caught instanceof ApiError
    ? caught.message
    : "Unable to save the record. Try again.";
}

export function IncomeDialog({
  month,
  item,
  currency,
  onClose,
  onSaved,
}: {
  month: string;
  item: IncomeDTO | null;
  currency: ExpenseCurrency;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [source, setSource] = useState(item?.source ?? "");
  const [entryMonth, setEntryMonth] = useState(item?.month ?? month);
  const [category, setCategory] = useState<IncomeCategory>(item?.category ?? "salary");
  const [amount, setAmount] = useState(
    item ? String(currency.fromUsd(item.amount)) : ""
  );
  const [note, setNote] = useState(item?.note ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    const value = Number(amount);
    if (!source.trim() || !Number.isFinite(value) || value <= 0) {
      setError("Enter a source and a positive amount.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const payload = {
        month: entryMonth,
        source: source.trim(),
        category,
        amount: currency.toUsd(value),
        note: note || null,
      };
      if (item) await updateIncome(item.id, payload);
      else await createIncome(payload);
      onSaved();
    } catch (caught) {
      setError(message(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{item ? "Edit income" : "Add income"}</DialogTitle>
          <DialogDescription>
            Amounts are stored in USD; the value you enter is converted using
            the selected display currency.
          </DialogDescription>
        </DialogHeader>
        {error && <p className="type-body-sm text-destructive" role="alert">{error}</p>}
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <Label htmlFor="income-source">Source</Label>
            <Input
              id="income-source"
              value={source}
              maxLength={120}
              onChange={(event) => setSource(event.target.value)}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <Label htmlFor="income-month">Month</Label>
              <Input
                id="income-month"
                type="month"
                value={entryMonth}
                onChange={(event) => setEntryMonth(event.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="income-amount">Amount</Label>
                <select
                  aria-label="Currency"
                  value={currency.currency}
                  className="h-7 rounded-md border border-input bg-background px-2 text-xs"
                  onChange={(event) =>
                    currency.setCurrency(event.target.value as typeof currency.currency)
                  }
                >
                  {CURRENCIES.map((code) => (
                    <option key={code} value={code}>{code}</option>
                  ))}
                </select>
              </div>
              <Input
                id="income-amount"
                type="number"
                min="0"
                step="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="income-category">Category</Label>
            <select
              id="income-category"
              value={category}
              className="flex h-9 rounded-lg border border-input bg-background px-3 text-sm"
              onChange={(event) => setCategory(event.target.value as IncomeCategory)}
            >
              {INCOME_CATEGORIES.map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="income-note">Note</Label>
            <Textarea
              id="income-note"
              value={note}
              maxLength={500}
              rows={3}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="button" disabled={busy} onClick={() => void save()}>
            {busy ? "Saving…" : item ? "Save income" : "Add income"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ExpenseDialog({
  month,
  item,
  currency,
  onClose,
  onSaved,
}: {
  month: string;
  item: ExpenseDTO | null;
  currency: ExpenseCurrency;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(item?.title ?? "");
  const [spentOn, setSpentOn] = useState(
    item?.spentOn ?? (month === new Date().toISOString().slice(0, 7)
      ? new Date().toISOString().slice(0, 10)
      : `${month}-01`)
  );
  const [category, setCategory] = useState<ExpenseCategory>(item?.category ?? "food");
  const [paymentMethod, setPaymentMethod] = useState<ExpenseDTO["paymentMethod"]>(
    item?.paymentMethod ?? "card"
  );
  const [amount, setAmount] = useState(item ? String(currency.fromUsd(item.amount)) : "");
  const [note, setNote] = useState(item?.note ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    const value = Number(amount);
    if (!title.trim() || !Number.isFinite(value) || value <= 0) {
      setError("Enter a description and a positive amount.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const payload = {
        spentOn,
        title: title.trim(),
        category,
        paymentMethod: paymentMethod as ExpenseDTO["paymentMethod"],
        amount: currency.toUsd(value),
        note: note || null,
      };
      if (item) await updateExpense(item.id, payload);
      else await createExpense(payload);
      onSaved();
    } catch (caught) {
      setError(message(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{item ? "Edit expense" : "Add expense"}</DialogTitle>
          <DialogDescription>Record a purchase in the selected month.</DialogDescription>
        </DialogHeader>
        {error && <p className="type-body-sm text-destructive" role="alert">{error}</p>}
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <Label htmlFor="expense-title">Description</Label>
            <Input
              id="expense-title"
              value={title}
              maxLength={160}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <Label htmlFor="expense-date">Date</Label>
              <Input
                id="expense-date"
                type="date"
                value={spentOn}
                onChange={(event) => setSpentOn(event.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="expense-amount">Amount</Label>
                <select
                  aria-label="Currency"
                  value={currency.currency}
                  className="h-7 rounded-md border border-input bg-background px-2 text-xs"
                  onChange={(event) =>
                    currency.setCurrency(event.target.value as typeof currency.currency)
                  }
                >
                  {CURRENCIES.map((code) => (
                    <option key={code} value={code}>{code}</option>
                  ))}
                </select>
              </div>
              <Input
                id="expense-amount"
                type="number"
                min="0"
                step="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <Label htmlFor="expense-category">Category</Label>
              <select
                id="expense-category"
                value={category}
                className="flex h-9 rounded-lg border border-input bg-background px-3 text-sm"
                onChange={(event) => setCategory(event.target.value as ExpenseCategory)}
              >
                {EXPENSE_CATEGORIES.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="expense-payment">Payment method</Label>
              <select
                id="expense-payment"
                value={paymentMethod}
                className="flex h-9 rounded-lg border border-input bg-background px-3 text-sm"
                onChange={(event) =>
                  setPaymentMethod(event.target.value as ExpenseDTO["paymentMethod"])
                }
              >
                {PAYMENT_METHODS.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="expense-note">Note</Label>
            <Textarea
              id="expense-note"
              value={note}
              maxLength={500}
              rows={3}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="button" disabled={busy} onClick={() => void save()}>
            {busy ? "Saving…" : item ? "Save expense" : "Add expense"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
