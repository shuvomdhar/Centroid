/** Safekey design constants, copied from the Safekey reference project. */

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

export const SAFEKEY_COLUMN_TYPES = [
  "text",
  "password",
  "email",
  "username",
  "url",
  "note",
  "number",
  "date",
] as const;

export type SafekeyColumnType = (typeof SAFEKEY_COLUMN_TYPES)[number];
export type SafekeyTemplate = keyof typeof SAFEKEY_TEMPLATES;

export interface TemplateColumn {
  name: string;
  type: SafekeyColumnType;
  isSecret: boolean;
  isRequired: boolean;
}

function field(
  name: string,
  type: SafekeyColumnType = "text",
  isSecret = false,
  isRequired = false
): TemplateColumn {
  return { name, type, isSecret, isRequired };
}

export const SAFEKEY_TEMPLATES = {
  blank: [],
  login: [
    field("Username", "username"),
    field("Password", "password", true, true),
    field("Website", "url"),
  ],
  social: [
    field("Username", "username"),
    field("Email", "email"),
    field("Password", "password", true, true),
    field("Recovery email", "email"),
    field("2FA backup codes", "note", true),
  ],
  api: [
    field("API key", "password", true, true),
    field("Environment"),
    field("Docs", "url"),
    field("Expires on", "date"),
  ],
  banking: [
    field("Account holder"),
    field("Account number"),
    field("PIN", "password", true),
    field("Routing number"),
    field("Website", "url"),
  ],
  identity: [
    field("Full name"),
    field("Document number"),
    field("Issued on", "date"),
    field("Expires on", "date"),
    field("Notes", "note"),
  ],
} as const satisfies Record<string, readonly TemplateColumn[]>;

export const MAX_COLUMNS_PER_FOLDER = 20;

/** Password fields can never be stored in plain text. */
export function normalizeSecrecy(
  type: SafekeyColumnType,
  isSecret: boolean
): boolean {
  return isSecret || type === "password";
}
