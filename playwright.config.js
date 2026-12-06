import { defineConfig, devices } from '@playwright/test';

const origin = 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: origin, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command:
      `bun run docs:build --output public-e2e --base-url ${origin}/sentinal/ && bun scripts/serve-docs.mjs public-e2e`,
    url: origin + '/sentinal/',
    timeout: 60000,
    reuseExistingServer: false,
  },
});
