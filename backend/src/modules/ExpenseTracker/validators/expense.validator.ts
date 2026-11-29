import { z } from "zod";
import { paginationQuerySchema } from "@shared/pagination/pagination";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from "../lib/constants";

const month = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "month must use the YYYY-MM format");

const date = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, "spentOn must use the YYYY-MM-DD format");

const amount = z.coerce.number().positive().max(999_999_999);

const note = z
  .string()
  .trim()
  .max(500)
  .optional()
  .nullable()
  .transform((value) => (value ? value : null));

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const incomeListQuerySchema = paginationQuerySchema.extend({
  status: z.enum(["active", "archived"]).default("active"),
  month: month.optional(),
  search: z.string().trim().min(1).max(100).optional(),
});

export const createIncomeSchema = z
  .object({
    month,
    source: z.string().trim().min(1).max(120),
    category: z.enum(INCOME_CATEGORIES).optional().default("salary"),
    amount,
    note,
  })
  .strict();

export const updateIncomeSchema = createIncomeSchema
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one income field is required",
  });

export const expenseListQuerySchema = paginationQuerySchema.extend({
  status: z.enum(["active", "archived"]).default("active"),
  month: month.optional(),
  category: z.enum(EXPENSE_CATEGORIES).optional(),
  search: z.string().trim().min(1).max(100).optional(),
});

export const createExpenseSchema = z
  .object({
    spentOn: date,
    title: z.string().trim().min(1).max(160),
    category: z.enum(EXPENSE_CATEGORIES).optional().default("other"),
    amount,
    paymentMethod: z.enum(PAYMENT_METHODS).optional().default("card"),
    note,
  })
  .strict();

export const updateExpenseSchema = createExpenseSchema
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one expense field is required",
  });

export const periodQuerySchema = z
  .object({
    month: month.optional(),
    year: z.coerce.number().int().min(2000).max(2100).optional(),
  })
  .strict();

export const pdfQuerySchema = periodQuerySchema.extend({
  currency: z
    .string()
    .regex(/^[A-Za-z]{3}$/)
    .optional()
    .default("USD"),
});

export type IncomeListQuery = z.infer<typeof incomeListQuerySchema>;
export type ExpenseListQuery = z.infer<typeof expenseListQuerySchema>;
export type CreateIncomeInput = z.infer<typeof createIncomeSchema>;
export type UpdateIncomeInput = z.infer<typeof updateIncomeSchema>;
export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>;
export type PeriodQuery = z.infer<typeof periodQuerySchema>;
export type PdfQuery = z.infer<typeof pdfQuerySchema>;
