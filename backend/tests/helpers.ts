import request from "supertest";
import { createApp } from "../src/core/app";
import prisma from "../src/core/config/prisma";

const env = (process.env.APP_ENV || "").toLowerCase();

if (env === "production" || process.env.NODE_ENV === "production") {
  throw new Error(
    "Refusing to run integration tests against a production environment."
  );
}

export const app = createApp();
export const origin =
  (process.env.FRONTEND_URL || "http://localhost:3000").split(",")[0].trim();

export interface TestUser {
  name: string;
  email: string;
  password: string;
}

export function uniqueUser(prefix: string): TestUser {
  const stamp = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  return {
    name: `Test ${prefix}`,
    email: `${prefix}_${stamp}@example.com`,
    password: "Password123!",
  };
}

export async function signUp(user: TestUser) {
  const agent = request.agent(app);
  const response = await agent
    .post("/api/auth/sign-up/email")
    .set("Origin", origin)
    .send(user);

  if (response.status !== 200) {
    throw new Error(
      `sign-up failed (${response.status}): ${JSON.stringify(response.body)}`
    );
  }

  return { agent, user, id: Number(response.body.user.id) };
}

export async function cleanupUsers(emails: string[]): Promise<void> {
  if (emails.length > 0) {
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
  }
  await prisma.$disconnect();
}
