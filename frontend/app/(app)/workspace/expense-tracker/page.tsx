import { ExpenseWorkspace } from "@/components/expense/expense-workspace";

/** Expense Tracker waits on the client session check in the (app) layout. */
export const instant = false;

export default function ExpenseTrackerPage() {
  return <ExpenseWorkspace />;
}
