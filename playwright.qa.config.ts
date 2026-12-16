import { defineConfig } from '@playwright/test'

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:4173'

// Pre-deployment QA: viewport matrix + mobile/tablet workflows against the production build
// (`vite preview`). Runs in the Chromium-based browsers installed on this machine.
// Screenshots go to qa/screenshots/ (git-ignored, never deployed).
export default defineConfig({
  testDir: 'tests/qa',
  timeout: 120_000,
  fullyParallel: true,
  workers: 3,
  reporter: [['list'], ['json', { outputFile: `${process.env.QA_OUT ?? 'qa'}/results.json` }]],
  outputDir: `${process.env.QA_OUT ?? 'qa'}/test-output`,
  use: {
    baseURL: BASE_URL,
    locale: 'sr-Latn-RS',
    timezoneId: 'Europe/Belgrade',
  },
  projects: [
    { name: 'edge', use: { channel: 'msedge' } },
    { name: 'chrome', use: { channel: 'chrome' } },
  ],
  // BASE_URL=https://… runs the same tests against a deployed build (no local server).
  webServer: process.env.BASE_URL ? undefined : {
    command: 'npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
    timeout: 120_000,
  },
})
