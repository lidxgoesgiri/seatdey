import { defineConfig, devices } from "@playwright/test";

const port = 3130;
// E2E_BASE_URL runs the same flows against a deployed site, for example https://seatdey.vercel.app.
const deployed = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: "e2e",
  testMatch: "**/*.e2e.ts",
  reporter: "list",
  // Phones are the main device; the installed Chrome avoids a separate browser download.
  use: { ...devices["Pixel 7"], channel: "chrome", baseURL: deployed ?? `http://localhost:${port}`, trace: "retain-on-failure" },
  webServer: deployed ? undefined : { command: `npm run start -- -p ${port}`, port, timeout: 60_000 },
});
