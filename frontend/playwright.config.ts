import { defineConfig, devices } from "@playwright/test";

const API_URL = process.env.E2E_API_URL || "http://127.0.0.1:5100";
const WEB_URL = process.env.E2E_WEB_URL || "http://127.0.0.1:3100";

/**
 * End-to-end suite uses disposable `e2e_*@example.com` accounts against the
 * local development database. Never point it at production.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: WEB_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  globalSetup: "./e2e/global-setup.ts",
  globalTeardown: "./e2e/global-teardown.ts",
  webServer: [
    {
      command: "npm run build && node dist/server.js",
      cwd: "../backend",
      url: `${API_URL}/api/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
      env: {
        FRONTEND_URL: WEB_URL,
        BETTER_AUTH_URL: API_URL,
        APP_URL: API_URL,
        PORT: "5100",
        HOST: "127.0.0.1",
      },
    },
    {
      command:
        "node -e \"require('fs').rmSync('.next-e2e',{recursive:true,force:true})\" && npm run build && npm run start -- --port 3100 --hostname 127.0.0.1",
      cwd: ".",
      url: WEB_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
      env: { NEXT_PUBLIC_API_BASE_URL: API_URL, E2E_RUN: "1" },
    },
  ],
});
