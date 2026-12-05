"use client";

import { useEffect, useState } from "react";

export const CURRENCIES = [
  "USD", "EUR", "GBP", "JPY", "CAD", "AUD", "CHF", "CNY", "INR", "BRL",
  "MXN", "SGD", "HKD", "NZD", "SEK", "NOK", "DKK", "PLN", "CZK", "HUF",
  "RON", "TRY", "ZAR", "KRW", "THB", "IDR", "MYR", "PHP", "VND", "AED",
  "SAR", "EGP", "NGN", "KES", "ARS",
] as const;

export type Currency = (typeof CURRENCIES)[number];

const STORAGE_KEY = "centroid.expense-rates-v1";
const CURRENCY_KEY = "centroid.expense-currency-v1";
const TTL = 12 * 60 * 60 * 1000;

function readStoredCurrency(): Currency {
  if (typeof window === "undefined") return "USD";
  try {
    const raw = window.localStorage.getItem(CURRENCY_KEY);
    return raw && (CURRENCIES as readonly string[]).includes(raw)
      ? (raw as Currency)
      : "USD";
  } catch {
    return "USD";
  }
}

interface CachedRates {
  rates: Record<string, number>;
  at: number;
}

function readCache(): Record<string, number> {
  if (typeof window === "undefined") return { USD: 1 };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { USD: 1 };
    const parsed = JSON.parse(raw) as CachedRates;
    if (Date.now() - parsed.at > TTL) return { USD: 1 };
    return { USD: 1, ...parsed.rates };
  } catch {
    return { USD: 1 };
  }
}

/** Display-only conversion. All stored amounts remain USD. */
export function useExpenseCurrency() {
  // The authenticated shell renders this hook on the client only, so reading
  // the saved currency in the initializer cannot cause a hydration mismatch.
  const [currency, setCurrencyState] = useState<Currency>(() => readStoredCurrency());
  const [rates, setRates] = useState<Record<string, number>>(() => readCache());
  const [refreshing, setRefreshing] = useState(false);

  /** Persist the display currency so it survives reloads and page changes. */
  const setCurrency = (next: Currency) => {
    setCurrencyState(next);
    try {
      window.localStorage.setItem(CURRENCY_KEY, next);
    } catch {
      // Private mode or a full quota: keep the in-memory value.
    }
  };

  const refresh = async () => {
    setRefreshing(true);
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      const response = await fetch("https://open.er-api.com/v6/latest/USD", {
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!response.ok) return;
      const data = (await response.json()) as { rates?: Record<string, number> };
      if (!data.rates) return;
      const next = { USD: 1, ...data.rates };
      setRates(next);
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ rates: next, at: Date.now() } satisfies CachedRates)
      );
    } catch {
      // Keep the last known rates or the USD fallback.
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (Object.keys(rates).length === 1) {
      const handle = setTimeout(() => void refresh(), 0);
      return () => clearTimeout(handle);
    }
    // Refresh once on mount; rates are read from the cache above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const format = (usd: number, compact = false) =>
    new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      notation: compact ? "compact" : "standard",
      maximumFractionDigits: compact ? 1 : 2,
    }).format(usd * (rates[currency] ?? 1));

  const toUsd = (value: number) => value / (rates[currency] ?? 1);
  const fromUsd = (usd: number) => usd * (rates[currency] ?? 1);

  return { currency, setCurrency, rates, refreshing, refresh, format, toUsd, fromUsd };
}

export type ExpenseCurrency = ReturnType<typeof useExpenseCurrency>;

export function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function monthOptions(): string[] {
  const result: string[] = [];
  const now = new Date();
  for (let i = 0; i < 13; i += 1) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    result.push(date.toISOString().slice(0, 7));
  }
  return result;
}

export function yearOptions(): number[] {
  const current = new Date().getUTCFullYear();
  return Array.from({ length: 7 }, (_, index) => current + 1 - index);
}

export function monthLabel(value: string): string {
  return new Date(`${value}-01T00:00:00Z`).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
