import { defineConfig } from '@playwright/test'

const PORT = 4173

// https://playwright.dev/docs/test-configuration
export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}/`,
    channel: process.env.PLAYWRIGHT_CHANNEL, // an installed browser, such as msedge, instead of Playwright's own
    viewport: { width: 1440, height: 900 },
    locale: 'en-US',
    timezoneId: 'America/Los_Angeles', // behind UTC, where dates handled as local time would be a day off
    trace: 'on-first-retry',
  },
  // The tests run on the built site, as it is published
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/`,
  },
})
