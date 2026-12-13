import { defineConfig, devices } from '@playwright/test'
import { ADRESSE } from './tests/e2e/reglages'

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: './test-results',
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  // Un seul Worker local et une seule base : les tests passent l'un après l'autre.
  workers: 1,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: ADRESSE,
    locale: 'fr-FR',
    timezoneId: 'Indian/Reunion',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'], viewport: { width: 375, height: 667 }, deviceScaleFactor: 2 },
    },
    {
      name: 'bureau',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
  ],
  webServer: {
    command: 'node tests/e2e/serveur.mjs',
    url: `${ADRESSE}/`,
    timeout: 300_000,
    // En local, un serveur déjà lancé par `node tests/e2e/serveur.mjs` est repris tel quel.
    reuseExistingServer: !process.env.CI,
    stdout: 'ignore',
    stderr: 'pipe',
  },
})
