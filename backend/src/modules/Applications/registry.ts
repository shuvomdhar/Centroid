/**
 * Developer-maintained registry of built-in Centroid feature areas.
 *
 * This is the single source of truth for the application registry. Edit this
 * list and run `npm run prisma:seed` to sync the database. Ordinary users have
 * no API to create, update or delete registry entries.
 *
 * Entries are `coming_soon` until their backend is approved and shipped, then
 * switched to `available`. No entry is ever advertised as functional early.
 */
export type ApplicationStatusValue =
  | "available"
  | "coming_soon"
  | "disabled";

export interface BuiltInApplication {
  key: string;
  label: string;
  description: string;
  route: string;
  iconKey: string;
  status: ApplicationStatusValue;
  displayOrder: number;
}

export const BUILT_IN_APPLICATIONS: BuiltInApplication[] = [
  {
    key: "notes",
    label: "Notes",
    description: "Capture and organise personal notes.",
    route: "/workspace/notes",
    iconKey: "notebook",
    status: "available",
    displayOrder: 10,
  },
  {
    key: "safekey",
    label: "Safekey",
    description: "Encrypted vaults for passwords, keys and sensitive notes.",
    route: "/workspace/safekey",
    iconKey: "lock",
    status: "available",
    displayOrder: 50,
  },
  {
    key: "expenses",
    label: "Expense Tracker",
    description: "Track income, spending and monthly reports in one ledger.",
    route: "/workspace/expense-tracker",
    iconKey: "chart",
    status: "available",
    displayOrder: 60,
  },
];
