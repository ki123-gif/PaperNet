import { defineConfig } from '@playwright/test'
import defaults from './playwright.config'

export default defineConfig({
  ...defaults,
  testMatch: '**/*.soak.ts',
  outputDir: 'soak.local',
  timeout: 680000,
})
