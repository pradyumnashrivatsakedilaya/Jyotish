import { defineConfig, devices } from '@playwright/test';

/** Tests the built app, served with the same security headers as the real site. `npm run test:e2e` builds it first. */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: true,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4174/', trace: 'retain-on-failure' },
  webServer: {
    command: 'npx vite preview --outDir .cache/e2e --port 4174 --strictPort',
    url: 'http://localhost:4174/',
    reuseExistingServer: true,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['iPhone 14'] } },
  ],
});
