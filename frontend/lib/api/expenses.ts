import { apiFetch } from "./client";
import { API_BASE_URL } from "./config";
import type {
  ContentStatus,
  ExpenseCategory,
  ExpenseDTO,
  ExpenseOverview,
  ExpenseReport,
  IncomeCategory,
  IncomeDTO,
  PaginatedData,
  PaymentMethod,
} from "./types";

export interface LedgerQuery {
  page?: number;
  pageSize?: number;
  status?: ContentStatus;
  month?: string;
  category?: string;
  search?: string;
}

export interface IncomeInput {
  month: string;
  source: string;
  category?: IncomeCategory;
  amount: number;
  note?: string | null;
}

export interface ExpenseInput {
  spentOn: string;
  title: string;
  category?: ExpenseCategory;
  amount: number;
  paymentMethod?: PaymentMethod;
  note?: string | null;
}

function queryString(values: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const result = params.toString();
  return result ? `?${result}` : "";
}

export function listIncomes(query: LedgerQuery = {}) {
  return apiFetch<PaginatedData<IncomeDTO>>(
    `/api/expense-tracker/incomes${queryString({ ...query })}`
  );
}

export function createIncome(input: IncomeInput) {
  return apiFetch<IncomeDTO>("/api/expense-tracker/incomes", {
    method: "POST",
    body: input,
  });
}

export function updateIncome(id: number, input: Partial<IncomeInput>) {
  return apiFetch<IncomeDTO>(`/api/expense-tracker/incomes/${id}`, {
    method: "PATCH",
    body: input,
  });
}

export function deleteIncome(id: number) {
  return apiFetch<null>(`/api/expense-tracker/incomes/${id}`, {
    method: "DELETE",
  });
}

export function listExpenses(query: LedgerQuery = {}) {
  return apiFetch<PaginatedData<ExpenseDTO>>(
    `/api/expense-tracker/expenses${queryString({ ...query })}`
  );
}

export function createExpense(input: ExpenseInput) {
  return apiFetch<ExpenseDTO>("/api/expense-tracker/expenses", {
    method: "POST",
    body: input,
  });
}

export function updateExpense(id: number, input: Partial<ExpenseInput>) {
  return apiFetch<ExpenseDTO>(`/api/expense-tracker/expenses/${id}`, {
    method: "PATCH",
    body: input,
  });
}

export function deleteExpense(id: number) {
  return apiFetch<null>(`/api/expense-tracker/expenses/${id}`, {
    method: "DELETE",
  });
}

export function getOverview(month: string) {
  return apiFetch<ExpenseOverview>(
    `/api/expense-tracker/overview${queryString({ month })}`
  );
}

export function getReport(year: number, month?: string) {
  return apiFetch<ExpenseReport>(
    `/api/expense-tracker/reports${queryString({ year, month })}`
  );
}

/** Downloads the backend-generated PDF statement. */
export async function downloadStatement(
  year: number,
  month: string | undefined,
  currency: string
) {
  const query = queryString({ year, month, currency });
  const response = await fetch(
    `${API_BASE_URL}/api/expense-tracker/export/pdf${query}`,
    { credentials: "include" }
  );
  if (!response.ok) throw new Error("Unable to download the statement.");
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `centroid-report-${month ?? year}.pdf`;
  anchor.click();
  URL.revokeObjectURL(url);
}
