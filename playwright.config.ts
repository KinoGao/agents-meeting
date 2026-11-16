import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: false,
  workers: 1,
  timeout: 30000,
  use: { baseURL: 'http://127.0.0.1:18790', channel: process.env.CI || process.platform !== 'win32' ? undefined : 'chrome', headless: true, viewport: { width: 1440, height: 1000 }, screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  webServer: { command: 'node tests/browser-server.ts', url: 'http://127.0.0.1:18790/api/auth/config', reuseExistingServer: false, timeout: 15000 },
})
