import prisma from "@core/config/prisma";
import { getPaginationWindow, paginate } from "@shared/pagination/pagination";
import type { PaginatedData } from "@shared/types/api.types";
import AppErrorHandler from "@utils/handlers/appError.handlers";
import {
  MONTH_LABELS,
  currentMonth,
  currentYear,
  monthEnd,
  monthStart,
  roundMoney,
  savingsRate,
} from "../lib/constants";
import type {
  CreateExpenseInput,
  CreateIncomeInput,
  ExpenseListQuery,
  IncomeListQuery,
  UpdateExpenseInput,
  UpdateIncomeInput,
} from "../validators/expense.validator";

type Lifecycle = "active" | "archived";

export interface IncomeDTO {
  id: number;
  month: string;
  source: string;
  category: string;
  amount: number;
  note: string | null;
  status: Lifecycle;
  createdAt: Date;
  updatedAt: Date;
}

export interface ExpenseDTO {
  id: number;
  spentOn: string;
  title: string;
  category: string;
  amount: number;
  paymentMethod: string;
  note: string | null;
  status: Lifecycle;
  createdAt: Date;
  updatedAt: Date;
}

export interface MonthPoint {
  month: number;
  label: string;
  income: number;
  expense: number;
  balance: number;
}

export interface CategoryTotal {
  category: string;
  total: number;
}

export interface ExpenseReport {
  year: number;
  month: string | null;
  totals: { income: number; expense: number; balance: number; savingsRate: number };
  yearTotals: {
    income: number;
    expense: number;
    balance: number;
    incomeCount: number;
    expenseCount: number;
  };
  months: MonthPoint[];
  days: Array<{ day: number; label: string; total: number }>;
  categories: CategoryTotal[];
  incomeCategories: CategoryTotal[];
  insights: {
    largestExpense: { title: string; amount: number; date: string } | null;
    topMerchant: { title: string; count: number; total: number } | null;
    activeDays: number;
    weekendAverage: number;
    weekdayAverage: number;
    averagePerActiveDay: number;
  };
}

function notFound(entity: string): AppErrorHandler {
  return new AppErrorHandler(`${entity} not found`, 404, "EXPENSE_NOT_FOUND");
}

function money(value: unknown): number {
  return roundMoney(Number((value as { toString(): string })?.toString?.() ?? value ?? 0));
}

function monthOf(value: Date): string {
  return value.toISOString().slice(0, 7);
}

function dayOf(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function toIncome(row: any): IncomeDTO {
  return {
    id: row.id,
    month: monthOf(row.month),
    source: row.source,
    category: row.category,
    amount: money(row.amount),
    note: row.note,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function toExpense(row: any): ExpenseDTO {
  return {
    id: row.id,
    spentOn: dayOf(row.spentOn),
    title: row.title,
    category: row.category,
    amount: money(row.amount),
    paymentMethod: row.paymentMethod,
    note: row.note,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function monthWhere(month?: string) {
  if (!month) return {};
  return { month: { gte: monthStart(month), lt: monthEnd(month) } };
}

function spentWhere(month?: string) {
  if (!month) return {};
  return { spentOn: { gte: monthStart(month), lt: monthEnd(month) } };
}

function categoryTotals(rows: Array<{ category: string; amount: number }>): CategoryTotal[] {
  const totals = new Map<string, number>();
  for (const row of rows) {
    totals.set(row.category, roundMoney((totals.get(row.category) ?? 0) + row.amount));
  }
  return [...totals.entries()]
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
}

function yearSeries(incomes: IncomeDTO[], expenses: ExpenseDTO[]): MonthPoint[] {
  return MONTH_LABELS.map((label, index) => {
    const monthNumber = index + 1;
    const income = roundMoney(
      incomes
        .filter((row) => Number(row.month.slice(5)) === monthNumber)
        .reduce((sum, row) => sum + row.amount, 0)
    );
    const expense = roundMoney(
      expenses
        .filter((row) => Number(row.spentOn.slice(5, 7)) === monthNumber)
        .reduce((sum, row) => sum + row.amount, 0)
    );
    return { month: monthNumber, label, income, expense, balance: roundMoney(income - expense) };
  });
}

export default class ExpenseService {
  // ---------------------------------------------------------------- incomes

  static async listIncomes(
    userId: number,
    query: IncomeListQuery
  ): Promise<PaginatedData<IncomeDTO>> {
    const { page, pageSize, status, month, search } = query;
    const where = {
      userId,
      status,
      ...monthWhere(month),
      ...(search
        ? {
            OR: [
              { source: { contains: search, mode: "insensitive" as const } },
              { note: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      prisma.income.count({ where }),
      prisma.income.findMany({
        where,
        orderBy: [{ month: "desc" }, { id: "desc" }],
        ...getPaginationWindow(page, pageSize),
      }),
    ]);
    return paginate(rows.map(toIncome), page, pageSize, total);
  }

  static async createIncome(
    userId: number,
    input: CreateIncomeInput
  ): Promise<IncomeDTO> {
    const created = await prisma.income.create({
      data: {
        userId,
        month: monthStart(input.month),
        source: input.source,
        category: input.category,
        amount: input.amount,
        note: input.note,
      },
    });
    return toIncome(created);
  }

  static async updateIncome(
    userId: number,
    id: number,
    input: UpdateIncomeInput
  ): Promise<IncomeDTO> {
    const updated = await prisma.income.updateMany({
      where: { id, userId, status: "active" },
      data: {
        month: input.month ? monthStart(input.month) : undefined,
        source: input.source,
        category: input.category,
        amount: input.amount,
        note: input.note,
      },
    });
    if (updated.count === 0) throw notFound("Income");
    const row = await prisma.income.findUniqueOrThrow({ where: { id } });
    return toIncome(row);
  }

  static async removeIncome(userId: number, id: number): Promise<void> {
    const result = await prisma.income.updateMany({
      where: { id, userId, status: "active" },
      data: { status: "archived" },
    });
    if (result.count === 0) throw notFound("Income");
  }

  // --------------------------------------------------------------- expenses

  static async listExpenses(
    userId: number,
    query: ExpenseListQuery
  ): Promise<PaginatedData<ExpenseDTO>> {
    const { page, pageSize, status, month, category, search } = query;
    const where = {
      userId,
      status,
      ...spentWhere(month),
      ...(category ? { category } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: "insensitive" as const } },
              { note: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      prisma.expense.count({ where }),
      prisma.expense.findMany({
        where,
        orderBy: [{ spentOn: "desc" }, { id: "desc" }],
        ...getPaginationWindow(page, pageSize),
      }),
    ]);
    return paginate(rows.map(toExpense), page, pageSize, total);
  }

  static async createExpense(
    userId: number,
    input: CreateExpenseInput
  ): Promise<ExpenseDTO> {
    const created = await prisma.expense.create({
      data: {
        userId,
        spentOn: new Date(`${input.spentOn}T00:00:00.000Z`),
        title: input.title,
        category: input.category,
        amount: input.amount,
        paymentMethod: input.paymentMethod,
        note: input.note,
      },
    });
    return toExpense(created);
  }

  static async updateExpense(
    userId: number,
    id: number,
    input: UpdateExpenseInput
  ): Promise<ExpenseDTO> {
    const updated = await prisma.expense.updateMany({
      where: { id, userId, status: "active" },
      data: {
        spentOn: input.spentOn ? new Date(`${input.spentOn}T00:00:00.000Z`) : undefined,
        title: input.title,
        category: input.category,
        amount: input.amount,
        paymentMethod: input.paymentMethod,
        note: input.note,
      },
    });
    if (updated.count === 0) throw notFound("Expense");
    const row = await prisma.expense.findUniqueOrThrow({ where: { id } });
    return toExpense(row);
  }

  static async removeExpense(userId: number, id: number): Promise<void> {
    const result = await prisma.expense.updateMany({
      where: { id, userId, status: "active" },
      data: { status: "archived" },
    });
    if (result.count === 0) throw notFound("Expense");
  }

  // --------------------------------------------------------------- overview

  static async overview(userId: number, month: string) {
    const [incomeRows, expenseRows] = await Promise.all([
      prisma.income.findMany({
        where: { userId, status: "active", ...monthWhere(month) },
        orderBy: [{ month: "desc" }, { id: "desc" }],
      }),
      prisma.expense.findMany({
        where: { userId, status: "active", ...spentWhere(month) },
        orderBy: [{ spentOn: "desc" }, { id: "desc" }],
      }),
    ]);

    const incomes = incomeRows.map(toIncome);
    const expenses = expenseRows.map(toExpense);
    const income = roundMoney(incomes.reduce((sum, row) => sum + row.amount, 0));
    const expense = roundMoney(expenses.reduce((sum, row) => sum + row.amount, 0));
    const year = Number(month.slice(0, 4));

    const [yearIncomes, yearExpenses] = await Promise.all([
      prisma.income.findMany({
        where: {
          userId,
          status: "active",
          month: { gte: new Date(`${year}-01-01T00:00:00Z`), lt: new Date(`${year + 1}-01-01T00:00:00Z`) },
        },
      }),
      prisma.expense.findMany({
        where: {
          userId,
          status: "active",
          spentOn: { gte: new Date(`${year}-01-01T00:00:00Z`), lt: new Date(`${year + 1}-01-01T00:00:00Z`) },
        },
      }),
    ]);

    return {
      month,
      year,
      income,
      expense,
      balance: roundMoney(income - expense),
      savingsRate: savingsRate(income, expense),
      incomeCount: incomes.length,
      expenseCount: expenses.length,
      series: yearSeries(yearIncomes.map(toIncome), yearExpenses.map(toExpense)),
      expenseCategories: categoryTotals(expenses),
      incomeCategories: categoryTotals(incomes),
      recentExpenses: expenses.slice(0, 6),
      recentIncomes: incomes.slice(0, 6),
    };
  }

  // ---------------------------------------------------------------- reports

  static async report(userId: number, year: number, month?: string): Promise<ExpenseReport> {
    if (month && Number(month.slice(0, 4)) !== year) {
      throw new AppErrorHandler(
        "month must belong to the selected year",
        400,
        "VALIDATION_ERROR"
      );
    }

    const yearStart = new Date(`${year}-01-01T00:00:00Z`);
    const yearEnd = new Date(`${year + 1}-01-01T00:00:00Z`);
    const periodIncomeWhere = month
      ? { userId, status: "active" as const, ...monthWhere(month) }
      : { userId, status: "active" as const, month: { gte: yearStart, lt: yearEnd } };
    const periodExpenseWhere = month
      ? { userId, status: "active" as const, ...spentWhere(month) }
      : { userId, status: "active" as const, spentOn: { gte: yearStart, lt: yearEnd } };

    const [periodIncomes, periodExpenses, yearIncomes, yearExpenses] = await Promise.all([
      prisma.income.findMany({ where: periodIncomeWhere }),
      prisma.expense.findMany({ where: periodExpenseWhere }),
      prisma.income.findMany({
        where: { userId, status: "active", month: { gte: yearStart, lt: yearEnd } },
      }),
      prisma.expense.findMany({
        where: { userId, status: "active", spentOn: { gte: yearStart, lt: yearEnd } },
      }),
    ]);

    const incomes = periodIncomes.map(toIncome);
    const expenses = periodExpenses.map(toExpense);
    const allYearIncomes = yearIncomes.map(toIncome);
    const allYearExpenses = yearExpenses.map(toExpense);

    const income = roundMoney(incomes.reduce((sum, row) => sum + row.amount, 0));
    const expense = roundMoney(expenses.reduce((sum, row) => sum + row.amount, 0));
    const yearIncome = roundMoney(allYearIncomes.reduce((sum, row) => sum + row.amount, 0));
    const yearExpense = roundMoney(allYearExpenses.reduce((sum, row) => sum + row.amount, 0));

    const daysInMonth = month
      ? new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate()
      : 0;
    const days = Array.from({ length: daysInMonth }, (_, index) => {
      const day = index + 1;
      const total = roundMoney(
        expenses
          .filter((row) => Number(row.spentOn.slice(8, 10)) === day)
          .reduce((sum, row) => sum + row.amount, 0)
      );
      return { day, label: String(day), total };
    });

    const largest = expenses.reduce<ExpenseDTO | null>(
      (best, row) => (!best || row.amount > best.amount ? row : best),
      null
    );
    const merchantMap = new Map<string, { count: number; total: number }>();
    for (const row of expenses) {
      const current = merchantMap.get(row.title) ?? { count: 0, total: 0 };
      merchantMap.set(row.title, {
        count: current.count + 1,
        total: roundMoney(current.total + row.amount),
      });
    }
    const topMerchantEntry = [...merchantMap.entries()].sort(
      (a, b) => b[1].count - a[1].count || b[1].total - a[1].total
    )[0];

    const activeDays = new Set(expenses.map((row) => row.spentOn)).size;
    let weekendTotal = 0;
    let weekdayTotal = 0;
    let weekendCount = 0;
    let weekdayCount = 0;
    for (const row of expenses) {
      const dayOfWeek = new Date(`${row.spentOn}T00:00:00Z`).getUTCDay();
      if (dayOfWeek === 0 || dayOfWeek === 6) {
        weekendTotal += row.amount;
        weekendCount += 1;
      } else {
        weekdayTotal += row.amount;
        weekdayCount += 1;
      }
    }

    return {
      year,
      month: month ?? null,
      totals: {
        income,
        expense,
        balance: roundMoney(income - expense),
        savingsRate: savingsRate(income, expense),
      },
      yearTotals: {
        income: yearIncome,
        expense: yearExpense,
        balance: roundMoney(yearIncome - yearExpense),
        incomeCount: allYearIncomes.length,
        expenseCount: allYearExpenses.length,
      },
      months: yearSeries(allYearIncomes, allYearExpenses),
      days,
      categories: categoryTotals(expenses),
      incomeCategories: categoryTotals(incomes),
      insights: {
        largestExpense: largest
          ? { title: largest.title, amount: largest.amount, date: largest.spentOn }
          : null,
        topMerchant: topMerchantEntry
          ? { title: topMerchantEntry[0], count: topMerchantEntry[1].count, total: topMerchantEntry[1].total }
          : null,
        activeDays,
        weekendAverage: weekendCount ? roundMoney(weekendTotal / weekendCount) : 0,
        weekdayAverage: weekdayCount ? roundMoney(weekdayTotal / weekdayCount) : 0,
        averagePerActiveDay: activeDays ? roundMoney(expense / activeDays) : 0,
      },
    };
  }

  static currentMonth = currentMonth;
  static currentYear = currentYear;
}
