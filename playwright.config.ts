import { defineConfig, devices } from "@playwright/test";

/**
 * E2E runs against a running server. Set E2E_BASE_URL to the staging/preview URL.
 * Local default: http://localhost:3000 (start `pnpm dev` or `pnpm preview` first).
 */
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "mobile-390", use: { ...devices["iPhone 13"] } },
    {
      name: "desktop-1280",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
    },
  ],
});
