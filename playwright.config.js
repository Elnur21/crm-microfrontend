import { defineConfig, devices } from '@playwright/test'

// End-to-end smoke tests against production builds of all five apps.
// Run `npm run build` first (the `test:e2e` script does this for you).
const apps = [
  ['customers', 5001],
  ['deals', 5002],
  ['dashboard', 5003],
  ['reports', 5004],
  ['shell', 5000],
]

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  fullyParallel: false,
  workers: 1,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:5000',
    trace: 'retain-on-failure',
    // Locally use the installed Edge/Chrome; CI installs Playwright's Chromium.
    ...devices['Desktop Chrome'],
    channel: process.env.CI ? undefined : process.env.PW_CHANNEL || 'msedge',
  },
  webServer: apps.map(([name, port]) => ({
    command: `npm run preview -w ${name}`,
    url: name === 'shell' ? `http://localhost:${port}` : `http://localhost:${port}/remoteEntry.js`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  })),
})
