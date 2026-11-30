import { defineConfig } from '@playwright/test'
import base from './playwright.config'

export default defineConfig({
  ...base,
  testMatch: '**/offline-pwa.spec.ts',
  testIgnore: [],
  outputDir: 'test-results/pwa',
  use: { ...base.use, baseURL: 'http://localhost:3100', serviceWorkers: 'allow' },
  webServer: {
    command: 'node .output/server/index.mjs',
    env: { NITRO_HOST: '127.0.0.1', NITRO_PORT: '3100' },
    url: 'http://localhost:3100/login',
    reuseExistingServer: false,
  },
})
