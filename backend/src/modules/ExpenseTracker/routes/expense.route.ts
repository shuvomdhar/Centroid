import { Router } from "express";
import { requireAuth } from "@shared/middleware/requireAuth.middleware";
import ExpenseController from "../controllers/expense.controller";

const router = Router();

router.use(requireAuth);

// Income ledger
router.get("/incomes", ExpenseController.incomesIndex);
router.post("/incomes", ExpenseController.incomesStore);
router.patch("/incomes/:id", ExpenseController.incomesUpdate);
router.delete("/incomes/:id", ExpenseController.incomesDestroy);

// Expense ledger
router.get("/expenses", ExpenseController.expensesIndex);
router.post("/expenses", ExpenseController.expensesStore);
router.patch("/expenses/:id", ExpenseController.expensesUpdate);
router.delete("/expenses/:id", ExpenseController.expensesDestroy);

// Aggregations and statement
router.get("/overview", ExpenseController.overview);
router.get("/reports", ExpenseController.reports);
router.get("/export/pdf", ExpenseController.exportPdf);

export default router;
