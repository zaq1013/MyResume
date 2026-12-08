import { defineConfig, devices } from '@playwright/test';

const PORT = 4321;
// Tests run against `astro preview`, which serves the real base path.
const base = (process.env.BASE_PATH ?? '/MyResume').replace(/\/?$/, '/');

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  // Tests assume a dark system setting unless they say otherwise.
  use: { baseURL: `http://localhost:${PORT}${base}`, trace: 'retain-on-failure', colorScheme: 'dark' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Desktop Chrome'], viewport: { width: 375, height: 812 } } },
  ],
  webServer: {
    command: `npx astro preview --port ${PORT}`,
    url: `http://localhost:${PORT}${base}`,
    reuseExistingServer: !process.env.CI,
  },
});
