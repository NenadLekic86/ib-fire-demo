import { defineConfig } from '@playwright/test'

// Pre-deployment QA: viewport matrix + mobile/tablet workflows against the production build
// (`vite preview`). Runs in the Chromium-based browsers installed on this machine.
// Screenshots go to qa/screenshots/ (git-ignored, never deployed).
export default defineConfig({
  testDir: 'tests/qa',
  timeout: 120_000,
  fullyParallel: true,
  workers: 3,
  reporter: [['list'], ['json', { outputFile: 'qa/results.json' }]],
  outputDir: 'qa/test-output',
  use: {
    baseURL: 'http://localhost:4173',
    locale: 'sr-Latn-RS',
    timezoneId: 'Europe/Belgrade',
  },
  projects: [
    { name: 'edge', use: { channel: 'msedge' } },
    { name: 'chrome', use: { channel: 'chrome' } },
  ],
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
    timeout: 120_000,
  },
})
