export const INCOME_CATEGORIES = [
  "salary",
  "freelance",
  "business",
  "investment",
  "gift",
  "other",
] as const;

export const EXPENSE_CATEGORIES = [
  "food",
  "housing",
  "transport",
  "shopping",
  "health",
  "entertainment",
  "education",
  "bills",
  "travel",
  "other",
] as const;

export const PAYMENT_METHODS = ["card", "cash", "bank", "mobile", "other"] as const;

export const CATEGORY_LABELS: Record<string, string> = {
  salary: "Salary",
  freelance: "Freelance",
  business: "Business",
  investment: "Investment",
  gift: "Gift",
  food: "Food",
  housing: "Housing",
  transport: "Transport",
  shopping: "Shopping",
  health: "Health",
  entertainment: "Entertainment",
  education: "Education",
  bills: "Bills",
  travel: "Travel",
  other: "Other",
};

export const PAYMENT_LABELS: Record<string, string> = {
  card: "Card",
  cash: "Cash",
  bank: "Bank",
  mobile: "Mobile",
  other: "Other",
};

export const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

export function currentYear(): number {
  return new Date().getUTCFullYear();
}

/** First day UTC of a YYYY-MM month. */
export function monthStart(month: string): Date {
  return new Date(`${month}-01T00:00:00.000Z`);
}

export function monthEnd(month: string): Date {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number, 1));
}

export function roundMoney(value: number, decimals = 8): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function savingsRate(income: number, expense: number): number {
  return income > 0 ? roundMoney(((income - expense) / income) * 100, 1) : 0;
}
