import { defineConfig, devices } from "@playwright/test";

// End-to-end tests for both tools. Run: npm run test:e2e (builds first).
// Runs in installed Microsoft Edge by default (no browser download). Set PW_CHANNEL=chromium
// to use Playwright's own Chromium after `npx playwright install chromium`.
// E2E_BASE_URL=https://ferrisswheel.vercel.app runs the same tests against a live deployment.
const PORT = 3472;
const live = process.env.E2E_BASE_URL;
const channel = process.env.PW_CHANNEL === "chromium" ? undefined : (process.env.PW_CHANNEL || "msedge");

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: live || `http://127.0.0.1:${PORT}`,
    permissions: ["clipboard-read", "clipboard-write"],
    channel,
  },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"], channel } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel } },
  ],
  webServer: live
    ? undefined
    : {
        command: `npm run start -- -p ${PORT} -H 127.0.0.1`,
        url: `http://127.0.0.1:${PORT}`,
        reuseExistingServer: true,
      },
});
