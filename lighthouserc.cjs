const { mkdtempSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const path = require('node:path')

const ADRESSE = 'http://localhost:8787'
const PAGES = ['/', '/formules', '/essai', '/planning', '/conseils/bien-manger-avant-une-seance']

// Sous WSL, Lighthouse créerait ici même un dossier « C:\… » pour le profil du navigateur.
const profil = mkdtempSync(path.join(tmpdir(), 'lighthouse-'))
process.on('exit', () => rmSync(profil, { recursive: true, force: true }))

/** Seuils du cahier des charges (sections 8 et 9), mesurés sur mobile avec une connexion 4G lente. */
module.exports = {
  ci: {
    collect: {
      startServerCommand: 'node tests/e2e/serveur.mjs',
      startServerReadyPattern: 'Ready on',
      startServerReadyTimeout: 300_000,
      url: PAGES.map((page) => ADRESSE + page),
      numberOfRuns: 3,
      settings: { chromeFlags: `--headless=new --no-sandbox --user-data-dir=${profil}` },
    },
    assert: {
      assertions: {
        'categories:performance': ['error', { minScore: 0.95 }],
        'categories:accessibility': ['error', { minScore: 0.95 }],
        'categories:best-practices': ['error', { minScore: 0.95 }],
        'categories:seo': ['error', { minScore: 0.95 }],
        'largest-contentful-paint': ['error', { maxNumericValue: 2000 }],
        'cumulative-layout-shift': ['error', { maxNumericValue: 0.05 }],
        'total-blocking-time': ['error', { maxNumericValue: 150 }],
        'resource-summary:script:size': ['error', { maxNumericValue: 120 * 1024 }],
      },
    },
    upload: { target: 'filesystem', outputDir: '.lighthouseci/rapports' },
  },
}
