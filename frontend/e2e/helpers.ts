import { expect, type APIRequestContext, type Page } from "@playwright/test";

export const API_URL = process.env.E2E_API_URL || "http://127.0.0.1:5100";
const PASSWORD = "TestPassword123!";
let sequence = 0;

export interface TestUser {
  email: string;
  password: string;
  name: string;
}

/** Creates a disposable account through the real sign-up endpoint. */
export async function createTestUser(request: APIRequestContext): Promise<TestUser> {
  sequence += 1;
  const user = {
    name: "E2E User",
    email: `e2e_${Date.now()}_${sequence}@example.com`,
    password: PASSWORD,
  };

  const response = await request.post(`${API_URL}/api/auth/sign-up/email`, {
    data: user,
  });
  expect(response.ok(), await response.text()).toBeTruthy();
  return user;
}

/** Signs in through the UI so cookies are set in the browser context. */
export async function signIn(page: Page, user: TestUser) {
  await page.goto("/signin");
  await page.getByLabel("Email address").fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page
    .getByRole("button", { name: "Sign in to Centroid", exact: true })
    .click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

export async function signOut(page: Page) {
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/signin$/);
}
