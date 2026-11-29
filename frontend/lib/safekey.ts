import type { SafekeyColumnType } from "@/lib/api/types";

export const SAFEKEY_COLORS = [
  "olive",
  "sage",
  "clay",
  "sand",
  "slate",
  "plum",
] as const;

export const SAFEKEY_ICONS = [
  "folder",
  "key",
  "globe",
  "bank",
  "briefcase",
  "user",
  "cloud",
  "gamepad",
  "mail",
  "lock",
  "code",
  "camera",
] as const;

export const SAFEKEY_COLUMN_TYPES: SafekeyColumnType[] = [
  "text",
  "password",
  "email",
  "username",
  "url",
  "note",
  "number",
  "date",
];

export const COLUMN_LABELS: Record<SafekeyColumnType, string> = {
  text: "Text",
  password: "Password",
  email: "Email",
  username: "Username",
  url: "URL",
  note: "Note",
  number: "Number",
  date: "Date",
};

export const COLOR_CLASSES: Record<string, string> = {
  olive: "bg-muted text-foreground",
  sage: "bg-secondary text-foreground",
  clay: "bg-tertiary-container text-foreground",
  sand: "bg-muted text-foreground",
  slate: "bg-secondary text-foreground",
  plum: "bg-accent text-foreground",
};

export const COLOR_SWATCHES: Record<string, string> = {
  olive: "bg-[#6b734c]",
  sage: "bg-[#8fa38a]",
  clay: "bg-[#b76f56]",
  sand: "bg-[#c2a878]",
  slate: "bg-[#64748b]",
  plum: "bg-[#8b6f9c]",
};

export const TEMPLATE_OPTIONS = [
  { key: "blank", label: "Blank", description: "Start from scratch" },
  { key: "login", label: "Login", description: "Username, password, website" },
  { key: "social", label: "Social", description: "Accounts and recovery codes" },
  { key: "api", label: "API", description: "Keys, environment and docs" },
  { key: "banking", label: "Banking", description: "Accounts and PIN" },
  { key: "identity", label: "Identity", description: "Documents and dates" },
] as const;

export const ICON_LABELS: Record<string, string> = {
  folder: "Folder",
  key: "Key",
  globe: "Globe",
  bank: "Bank",
  briefcase: "Briefcase",
  user: "Person",
  cloud: "Cloud",
  gamepad: "Games",
  mail: "Mail",
  lock: "Lock",
  code: "Code",
  camera: "Camera",
};

/** Converts a stored field value to an HTML input type. */
export function inputTypeFor(type: SafekeyColumnType): string {
  switch (type) {
    case "password":
      return "password";
    case "email":
      return "email";
    case "url":
      return "url";
    case "number":
      return "number";
    case "date":
      return "date";
    default:
      return "text";
  }
}
