import { defineConfig } from "@playwright/test";
const live = process.env.BASE_URL;
export default defineConfig({
  testDir: "tests/e2e",
  workers: 4,
  fullyParallel: true,
  timeout: 30000,
  retries: 0,
  reporter: [["list"], ["json", { outputFile: process.env.E2E_OUT ?? "reports/e2e.json" }]],
  use: { baseURL: live ?? "http://localhost:3100", screenshot: "only-on-failure", channel: process.env.PW_CHANNEL },
  projects: [
    { name: "phone-390x844", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
    { name: "desktop-1440x900", use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: live ? undefined : { command: "npx next start -p 3100", port: 3100, reuseExistingServer: true, timeout: 60000 },
});