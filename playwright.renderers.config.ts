import { defineConfig } from '@playwright/test'

const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
export default defineConfig({
  testDir: './tests/browser-renderers', workers: 1, retries: 0, timeout: 75_000, expect: { timeout: 8000 },
  forbidOnly: Boolean(process.env.CI), outputDir: 'test-results/renderers/artifacts',
  reporter: [['list'], ['json', { outputFile: 'test-results/renderers/results.json' }]],
  use: { baseURL: 'http://127.0.0.1:4174', browserName: 'chromium', actionTimeout: 10000, navigationTimeout: 20000,
    launchOptions: executablePath ? { executablePath } : {}, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'desktop-light', use: { viewport: { width: 1366, height: 900 }, colorScheme: 'light' } },
    { name: 'desktop-dark', use: { viewport: { width: 1366, height: 900 }, colorScheme: 'dark' } },
    { name: 'phone-light', use: { viewport: { width: 390, height: 844 }, colorScheme: 'light', isMobile: true, hasTouch: true } },
    { name: 'phone-dark', use: { viewport: { width: 390, height: 844 }, colorScheme: 'dark', isMobile: true, hasTouch: true } },
  ],
  webServer: { command: 'node_modules/.bin/vite build --config vite.renderers.config.ts && node scripts/serve-renderers.mjs',
    url: 'http://127.0.0.1:4174/__renderer/health', reuseExistingServer: false, timeout: 180000 },
})
