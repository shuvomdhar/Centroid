/** Types mirror the frozen backend contract in backend/API.md. */

export interface ApiEnvelope<T> {
  status: "success" | "fail" | "error";
  message: string;
  timestamp: string;
  data: T | null;
  errorCode: string;
  meta?: Record<string, unknown>;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedData<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  status?: "active" | "inactive" | "archive" | "failure";
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationDTO {
  key: string;
  label: string;
  description: string;
  route: string;
  iconKey: string;
  status: "available" | "coming_soon" | "disabled";
  displayOrder: number;
}

/** Lifecycle shared by notes and ideas. Deleting archives the record. */
export type ContentStatus = "active" | "archived";

export interface NoteDTO {
  id: number;
  title: string;
  content: string;
  status: ContentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SessionDTO {
  id: number;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  ipAddress: string | null;
  userAgent: string | null;
  current: boolean;
}

export interface AppearanceDTO {
  theme: "light" | "dark" | "system";
}

/** Everything the authenticated shell needs for its first render. */
export interface BootstrapDTO {
  user: PublicUser;
  appearance: AppearanceDTO;
}

export type IdeaStatus =
  | "planned"
  | "in_progress"
  | "feature_request"
  | "completed";

export interface IdeaDTO {
  id: number;
  title: string;
  description: string;
  descriptionText: string;
  boardStatus: IdeaStatus;
  status: ContentStatus;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export type SafekeyColumnType =
  | "text"
  | "password"
  | "email"
  | "username"
  | "url"
  | "note"
  | "number"
  | "date";

export interface SafekeyColumnDTO {
  id: number;
  name: string;
  type: SafekeyColumnType;
  isSecret: boolean;
  isRequired: boolean;
  position: number;
  status: ContentStatus;
}

export interface SafekeyFolderDTO {
  id: number;
  name: string;
  description: string;
  color: string;
  icon: string;
  status: ContentStatus;
  createdAt: string;
  updatedAt: string;
  itemCount: number;
  columnNames: string[];
  columns: SafekeyColumnDTO[];
}

export interface SafekeyValueDTO {
  columnId: number;
  name: string;
  type: SafekeyColumnType;
  isSecret: boolean;
  value: string | null;
  hasValue: boolean;
}

export interface SafekeyItemDTO {
  id: number;
  title: string;
  notes: string;
  status: ContentStatus;
  folderId: number;
  folderName: string;
  createdAt: string;
  updatedAt: string;
  values: SafekeyValueDTO[];
}

export interface SafekeySearchHit {
  id: number;
  title: string;
  notes: string;
  folderId: number;
  folderName: string;
  folderColor: string;
  folderIcon: string;
  updatedAt: string;
  matchedField: "title" | "notes" | "field";
}

export type IncomeCategory =
  | "salary"
  | "freelance"
  | "business"
  | "investment"
  | "gift"
  | "other";

export type ExpenseCategory =
  | "food"
  | "housing"
  | "transport"
  | "shopping"
  | "health"
  | "entertainment"
  | "education"
  | "bills"
  | "travel"
  | "other";

export type PaymentMethod = "card" | "cash" | "bank" | "mobile" | "other";

export interface IncomeDTO {
  id: number;
  month: string;
  source: string;
  category: IncomeCategory;
  amount: number;
  note: string | null;
  status: ContentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseDTO {
  id: number;
  spentOn: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  paymentMethod: PaymentMethod;
  note: string | null;
  status: ContentStatus;
  createdAt: string;
  updatedAt: string;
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

export interface ExpenseOverview {
  month: string;
  year: number;
  income: number;
  expense: number;
  balance: number;
  savingsRate: number;
  incomeCount: number;
  expenseCount: number;
  series: MonthPoint[];
  expenseCategories: CategoryTotal[];
  incomeCategories: CategoryTotal[];
  recentExpenses: ExpenseDTO[];
  recentIncomes: IncomeDTO[];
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
