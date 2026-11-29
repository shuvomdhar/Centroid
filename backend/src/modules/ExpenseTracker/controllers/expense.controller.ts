import { Request, Response } from "express";
import prisma from "@core/config/prisma";
import ResponseHandler from "@utils/handlers/response.handlers";
import { validateSchema } from "@utils/helpers/validate.helper";
import AppErrorHandler from "@utils/handlers/appError.handlers";
import ExpenseService from "../services/expense.service";
import { buildStatementPdf } from "../lib/pdf";
import { currentMonth, currentYear } from "../lib/constants";
import {
  createExpenseSchema,
  createIncomeSchema,
  expenseListQuerySchema,
  idParamSchema,
  incomeListQuerySchema,
  pdfQuerySchema,
  periodQuerySchema,
  updateExpenseSchema,
  updateIncomeSchema,
} from "../validators/expense.validator";

export default class ExpenseController {
  static async incomesIndex(req: Request, res: Response): Promise<any> {
    const query = validateSchema(incomeListQuerySchema, req.query);
    const incomes = await ExpenseService.listIncomes((req as any).userId, query);
    return ResponseHandler.sendSuccess(res, "Incomes retrieved", incomes);
  }

  static async incomesStore(req: Request, res: Response): Promise<any> {
    const input = validateSchema(createIncomeSchema, req.body);
    const income = await ExpenseService.createIncome((req as any).userId, input);
    return ResponseHandler.sendSuccess(res, "Income created", income);
  }

  static async incomesUpdate(req: Request, res: Response): Promise<any> {
    const { id } = validateSchema(idParamSchema, req.params);
    const input = validateSchema(updateIncomeSchema, req.body);
    const income = await ExpenseService.updateIncome((req as any).userId, id, input);
    return ResponseHandler.sendSuccess(res, "Income updated", income);
  }

  static async incomesDestroy(req: Request, res: Response): Promise<any> {
    const { id } = validateSchema(idParamSchema, req.params);
    await ExpenseService.removeIncome((req as any).userId, id);
    return ResponseHandler.sendSuccess(res, "Income deleted");
  }

  static async expensesIndex(req: Request, res: Response): Promise<any> {
    const query = validateSchema(expenseListQuerySchema, req.query);
    const expenses = await ExpenseService.listExpenses((req as any).userId, query);
    return ResponseHandler.sendSuccess(res, "Expenses retrieved", expenses);
  }

  static async expensesStore(req: Request, res: Response): Promise<any> {
    const input = validateSchema(createExpenseSchema, req.body);
    const expense = await ExpenseService.createExpense((req as any).userId, input);
    return ResponseHandler.sendSuccess(res, "Expense created", expense);
  }

  static async expensesUpdate(req: Request, res: Response): Promise<any> {
    const { id } = validateSchema(idParamSchema, req.params);
    const input = validateSchema(updateExpenseSchema, req.body);
    const expense = await ExpenseService.updateExpense((req as any).userId, id, input);
    return ResponseHandler.sendSuccess(res, "Expense updated", expense);
  }

  static async expensesDestroy(req: Request, res: Response): Promise<any> {
    const { id } = validateSchema(idParamSchema, req.params);
    await ExpenseService.removeExpense((req as any).userId, id);
    return ResponseHandler.sendSuccess(res, "Expense deleted");
  }

  static async overview(req: Request, res: Response): Promise<any> {
    const query = validateSchema(periodQuerySchema, req.query);
    const data = await ExpenseService.overview(
      (req as any).userId,
      query.month ?? currentMonth()
    );
    return ResponseHandler.sendSuccess(res, "Overview retrieved", data);
  }

  static async reports(req: Request, res: Response): Promise<any> {
    const query = validateSchema(periodQuerySchema, req.query);
    const data = await ExpenseService.report(
      (req as any).userId,
      query.year ?? currentYear(),
      query.month
    );
    return ResponseHandler.sendSuccess(res, "Report retrieved", data);
  }

  static async exportPdf(req: Request, res: Response): Promise<any> {
    const query = validateSchema(pdfQuerySchema, req.query);
    const report = await ExpenseService.report(
      (req as any).userId,
      query.year ?? currentYear(),
      query.month
    );
    const account = await prismaUser((req as any).userId);
    const pdf = await buildStatementPdf(report, account, query.currency.toUpperCase());
    const name = query.month ?? String(query.year ?? currentYear());
    res.status(200);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="centroid-report-${name}.pdf"`
    );
    return res.end(pdf);
  }
}

async function prismaUser(userId: number) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { name: true, email: true },
  });
  if (!user) throw new AppErrorHandler("User not found", 404, "USER_NOT_FOUND");
  return user;
}
