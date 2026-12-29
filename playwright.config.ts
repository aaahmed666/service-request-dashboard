import { defineConfig } from "@playwright/test";

const PORT = 3401;

// Tests run against the production build: `npm run build` first.
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  forbidOnly: !!process.env.CI,
  fullyParallel: true,
  workers: 2,
  reporter: "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  webServer: {
    command: `npx next start -p ${PORT}`,
    // Request statuses stay still, so only the tests change them. Providers keep moving.
    env: { SIMULATE_REQUESTS: "false" },
    url: `http://localhost:${PORT}/login`,
    reuseExistingServer: false,
  },
});
