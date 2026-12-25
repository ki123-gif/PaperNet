import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/field.check.ts',
  workers: 1,
  timeout: 75000,
  expect: { timeout: 6500 },
  use: { viewport: { width: 1440, height: 900 }, actionTimeout: 6500 },
})
