import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 35000,
  expect: { timeout: 6500 },
  use: { viewport: { width: 1440, height: 900 }, actionTimeout: 6000 },
})
