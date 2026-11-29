import { expect, test } from "@playwright/test";
import { API_URL, createTestUser, signIn } from "./helpers";

test("protected APIs reject unauthenticated requests", async ({ request }) => {
  const response = await request.get(`${API_URL}/api/notes`);
  expect(response.status()).toBe(401);
  expect(await response.json()).toMatchObject({
    status: "fail",
    errorCode: "UNAUTHENTICATED",
  });
});

test("a user cannot read, update or delete another user's note", async ({
  playwright,
}) => {
  const contextA = await playwright.request.newContext();
  const contextB = await playwright.request.newContext();
  await createTestUser(contextA);
  await createTestUser(contextB);

  const created = await contextA.post(`${API_URL}/api/notes`, {
    data: { title: "Private note", content: "Only owner can read this." },
  });
  expect(created.ok()).toBeTruthy();
  const noteId = (await created.json()).data.id as number;

  for (const [method, path] of [
    ["GET", `/api/notes/${noteId}`],
    ["PATCH", `/api/notes/${noteId}`],
    ["DELETE", `/api/notes/${noteId}`],
  ] as const) {
    const response = await contextB.fetch(`${API_URL}${path}`, {
      method,
      ...(method === "PATCH" ? { data: { title: "Stolen" } } : {}),
    });
    expect(response.status(), `${method} ${path}`).toBe(404);
    expect((await response.json()).errorCode).toBe("NOTE_NOT_FOUND");
  }

  const ownerStillHasIt = await contextA.get(`${API_URL}/api/notes/${noteId}`);
  expect(ownerStillHasIt.ok()).toBeTruthy();
});

test("invalid note payloads return a stable validation error", async ({
  request,
}) => {
  await createTestUser(request);
  const response = await request.post(`${API_URL}/api/notes`, {
    data: { title: "   " },
  });
  expect(response.status()).toBe(400);
  expect((await response.json()).errorCode).toBe("VALIDATION_ERROR");
});

test("mobile layout has no horizontal overflow and controls are named", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");

  await expect(page.getByRole("main")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Account" })).toBeVisible();

  const unnamed = await page
    .locator("button")
    .evaluateAll((buttons) =>
      buttons.filter(
        (button) =>
          !button.getAttribute("aria-label") && !button.textContent?.trim()
      ).length
    );
  expect(unnamed).toBe(0);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow).toBeLessThanOrEqual(1);

  await signIn(page, await createTestUser(request));
  await expect(
    page.getByRole("button", { name: "Open navigation" })
  ).toBeVisible();
  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(page.getByRole("navigation", { name: "Primary navigation" })).toBeVisible();
});
