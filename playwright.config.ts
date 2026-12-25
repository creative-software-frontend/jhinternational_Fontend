import { defineConfig, devices } from "@playwright/test"
import fs from "node:fs"

const projectRoot = process.cwd()

const webServer =
  fs.existsSync(`${projectRoot}/.next`)
    ? {
        command: "npm run start",
        port: 3000,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
        existingServerTimeout: 300_000,
      }
    : undefined

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  use: {
    baseURL: process.env.E2E_BASE_URL || "http://localhost:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "Desktop Chrome",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
  reporter: [["list"], ["html", { open: "never" }]],
  ...(webServer ? { webServer } : {}),
})
