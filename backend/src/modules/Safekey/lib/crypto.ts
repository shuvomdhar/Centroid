import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import AppErrorHandler from "@utils/handlers/appError.handlers";

const PREFIX = "v1";

function key(): Buffer {
  const raw = process.env.SAFEKEY_ENCRYPTION_KEY ?? "";
  if (!/^[0-9a-fA-F]{64}$/.test(raw)) {
    throw new AppErrorHandler(
      "Safekey encryption is not configured. Set SAFEKEY_ENCRYPTION_KEY to 64 hex characters.",
      500,
      "ENCRYPTION_NOT_CONFIGURED",
      false
    );
  }
  return Buffer.from(raw, "hex");
}

/** Binds a ciphertext to one user, item and column. */
export function encryptionContext(
  userId: number,
  itemId: number,
  columnId: number
): string {
  return `${PREFIX}:${userId}:${itemId}:${columnId}`;
}

export function encryptSecret(value: string, context: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(Buffer.from(context, "utf8"));
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return [
    PREFIX,
    iv.toString("base64url"),
    tag.toString("base64url"),
    encrypted.toString("base64url"),
  ].join(".");
}

export function decryptSecret(value: string, context: string): string {
  const parts = value.split(".");
  if (parts.length !== 4 || parts[0] !== PREFIX) {
    throw new AppErrorHandler(
      "Stored value is not a Safekey encrypted secret.",
      500,
      "DECRYPTION_FAILED",
      false
    );
  }

  try {
    const iv = Buffer.from(parts[1], "base64url");
    const tag = Buffer.from(parts[2], "base64url");
    const ciphertext = Buffer.from(parts[3], "base64url");
    const decipher = createDecipheriv("aes-256-gcm", key(), iv);
    decipher.setAAD(Buffer.from(context, "utf8"));
    decipher.setAuthTag(tag);
    return Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    throw new AppErrorHandler(
      "Unable to decrypt this secret.",
      500,
      "DECRYPTION_FAILED",
      false
    );
  }
}
