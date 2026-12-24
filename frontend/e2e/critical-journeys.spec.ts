import { expect, test } from "@playwright/test";
import { API_URL, createTestUser, signIn, signOut } from "./helpers";

test("a new user can sign in, persist theme, manage notes and sign out", async ({
  page,
  request,
}) => {
  const user = await createTestUser(request);
  await signIn(page, user);
  await expect(page.getByRole("link", { name: "Notes", exact: true })).toBeVisible();

  // The authenticated shell needs both values in one round trip.
  const bootstrap = await request.get(`${API_URL}/api/me/bootstrap`);
  expect(bootstrap.ok()).toBeTruthy();
  const bootstrapBody = await bootstrap.json();
  expect(bootstrapBody.data.user.email).toBe(user.email);
  expect(bootstrapBody.data.appearance.theme).toBe("system");

  const themeTrigger = page
    .locator('header button[title="Change theme"]')
    .first();
  await themeTrigger.click();
  const patch = page.waitForResponse(
    (response) =>
      response.url().includes("/api/settings/appearance") &&
      response.request().method() === "PATCH"
  );
  await page.getByRole("menuitem", { name: /Dark/ }).click();
  await patch;
  await expect(page.locator("html")).toHaveClass(/dark/);

  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  const appearance = await page.request.get(`${API_URL}/api/settings/appearance`);
  expect(await appearance.json()).toMatchObject({ data: { theme: "dark" } });

  await page.getByRole("link", { name: "Notes", exact: true }).click();
  await expect(page).toHaveURL(/\/workspace\/notes$/);

  await page.getByRole("button", { name: "New note" }).click();
  const createdResponse = page.waitForResponse(
    (response) =>
      response.url().includes("/api/notes") &&
      response.request().method() === "POST"
  );
  await page.getByLabel("Title").fill("E2E note");
  await page.getByLabel("Content").fill("Created by Playwright");
  await createdResponse;
  await expect(page.getByText("All changes saved")).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();
  const note = page.getByRole("heading", { name: "E2E note" });
  await expect(note).toBeVisible();

  await page.getByRole("button", { name: "Edit E2E note" }).click();
  const updatedResponse = page.waitForResponse(
    (response) =>
      response.url().includes("/api/notes/") &&
      response.request().method() === "PATCH"
  );
  await page.getByLabel("Title").fill("E2E note edited");
  await updatedResponse;
  await expect(page.getByText("All changes saved")).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();
  const edited = page.getByRole("heading", { name: "E2E note edited" });
  await expect(edited).toBeVisible();

  await page.getByRole("button", { name: "Delete E2E note edited" }).click();
  await page.getByRole("button", { name: "Delete note" }).click();
  await expect(edited).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Deleted", exact: true })
  ).toHaveCount(0);

  await signOut(page);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/signin$/);
});

test("a multi-paragraph selection becomes one code block", async ({
  page,
  request,
}) => {
  await signIn(page, await createTestUser(request));
  await page.goto("/workspace/notes");
  await page.getByRole("button", { name: "New note" }).click();
  await page.getByLabel("Title").fill("Code block note");

  const content = page.getByLabel("Content");
  await content.click();
  await page.keyboard.type("Line one");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Line two");
  await page.keyboard.press("Control+A");

  await page.getByRole("button", { name: "Code block" }).click();

  const blocks = page.locator(".tiptap pre");
  await expect(blocks).toHaveCount(1);
  await expect(blocks).toContainText("Line one");
  await expect(blocks).toContainText("Line two");

  // Clicking the button again inside that single block restores paragraphs.
  await page.getByRole("button", { name: "Code block" }).click();
  await expect(blocks).toHaveCount(0);
});

test("expense tracker shows, edits and charts income and expenses", async ({
  page,
  request,
}) => {
  await signIn(page, await createTestUser(request));
  await page.goto("/workspace/expense-tracker");
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();

  // Income: create and confirm the ledger row appears.
  await page.getByRole("tab", { name: "Income" }).click();
  await page.locator("header").getByRole("button", { name: "Add income" }).click();
  const incomeDialog = page.getByRole("dialog");
  await incomeDialog.getByLabel("Source").fill("E2E Salary");
  await incomeDialog.getByLabel("Amount").fill("2500");
  const incomeCreated = page.waitForResponse(
    (response) =>
      response.url().includes("/api/expense-tracker/incomes") &&
      response.request().method() === "POST"
  );
  await incomeDialog.getByRole("button", { name: "Add income" }).click();
  await incomeCreated;
  await expect(
    page.getByRole("cell", { name: "E2E Salary", exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Income vs expenses" })
  ).toBeVisible();

  // Edit the income entry.
  await page.getByRole("button", { name: "Edit E2E Salary" }).click();
  const editDialog = page.getByRole("dialog");
  await editDialog.getByLabel("Source").fill("E2E Salary Edited");
  const incomeUpdated = page.waitForResponse(
    (response) =>
      response.url().includes("/api/expense-tracker/incomes/") &&
      response.request().method() === "PATCH"
  );
  await editDialog.getByRole("button", { name: "Save income" }).click();
  await incomeUpdated;
  await expect(
    page.getByRole("cell", { name: "E2E Salary Edited", exact: true })
  ).toBeVisible();

  // Expenses: create and confirm the ledger row appears.
  await page.getByRole("tab", { name: "Expenses" }).click();
  await page.locator("header").getByRole("button", { name: "Add expense" }).click();
  const expenseDialog = page.getByRole("dialog");
  await expenseDialog.getByLabel("Description").fill("E2E Coffee");
  await expenseDialog.getByLabel("Amount").fill("12.5");
  const expenseCreated = page.waitForResponse(
    (response) =>
      response.url().includes("/api/expense-tracker/expenses") &&
      response.request().method() === "POST"
  );
  await expenseDialog.getByRole("button", { name: "Add expense" }).click();
  await expenseCreated;
  await expect(
    page.getByRole("cell", { name: "E2E Coffee", exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Income vs expenses" })
  ).toBeVisible();
});

test("ideas live inside Notes and can be moved on the board", async ({
  page,
  request,
}) => {
  await signIn(page, await createTestUser(request));
  await page.getByRole("link", { name: "Notes", exact: true }).click();

  await page.getByRole("tab", { name: "Ideas" }).click();
  await page.getByRole("button", { name: "New idea" }).first().click();
  await page.getByLabel("Idea title").fill("E2E idea");
  await page.getByLabel("Description").fill("Shared by the editor and board.");
  await page.getByRole("button", { name: "Save idea" }).click();
  await expect(page.getByText("E2E idea").first()).toBeVisible();

  await page.getByRole("tab", { name: "Board" }).click();
  const card = page.locator("article").filter({ hasText: "E2E idea" });
  await expect(card).toBeVisible();
  await card.getByRole("combobox").selectOption("in_progress");
  await expect(
    page.getByRole("region", { name: "In Progress ideas" })
  ).toContainText("E2E idea");
});

test("Home and About sections are linked in the header and tracked while scrolling", async ({
  page,
}) => {
  await page.goto("/");
  const primaryNav = page.getByRole("navigation", { name: "Primary" });
  const homeLink = primaryNav.getByRole("link", { name: "Home" });
  const aboutLink = primaryNav.getByRole("link", { name: "About" });

  await expect(homeLink).toHaveAttribute("href", "/#home");
  await expect(homeLink).toHaveAttribute("aria-current", "location");
  await expect(
    page.getByRole("heading", { name: "Built-in feature areas" })
  ).toHaveCount(0);

  await aboutLink.click();
  await expect(page).toHaveURL(/#about$/);
  await expect(aboutLink).toHaveAttribute("aria-current", "location");

  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(homeLink).toHaveAttribute("aria-current", "location");
});

test("a signed-out visitor's theme choice persists across reloads", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator('header button[title="Change theme"]').click();
  await page.getByRole("menuitem", { name: /Dark/ }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);

  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
});

test("unavailable feature areas show an explicit coming-soon state", async ({
  page,
  request,
}) => {
  await signIn(page, await createTestUser(request));
  await page.goto("/workspace/tasks");
  await expect(page.getByRole("heading", { name: "Tasks" })).toBeVisible();
  await expect(page.getByText("Feature coming soon")).toBeVisible();
});
