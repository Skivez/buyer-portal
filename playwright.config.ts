import { defineConfig, devices } from "@playwright/test";

const url = process.env.TEST_URL ?? "http://127.0.0.1:3217";

export default defineConfig({
  testDir: "./e2e",
  reporter: "line",
  forbidOnly: !!process.env.CI,
  workers: 2,
  use: {
    baseURL: url,
    locale: "ru-RU",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], channel: process.env.BROWSER_CHANNEL },
    },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: process.env.BROWSER_CHANNEL } },
  ],
  webServer: process.env.TEST_URL
    ? undefined
    : {
        command: "npm run start -- --hostname 127.0.0.1 --port 3217",
        url,
      },
});
