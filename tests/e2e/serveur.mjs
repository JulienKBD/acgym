/**
 * Prépare le Worker des tests e2e : construction si le code a changé, base neuve, puis démarrage.
 * Lancé par Playwright (playwright.config.ts).
 */
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, readdirSync, rmSync, statSync } from 'node:fs'
import path from 'node:path'
import { ADRESSE, DOSSIER_DES_DONNEES, PORT } from './reglages.ts'

const SOURCES = ['src', 'public', 'next.config.ts', 'open-next.config.ts', 'pnpm-lock.yaml']
const CONSTRUCTION = '.open-next/worker.js'

const plusRecent = (chemin) => {
  const infos = statSync(chemin)
  if (!infos.isDirectory()) return infos.mtimeMs
  return Math.max(0, ...readdirSync(chemin).map((nom) => plusRecent(path.join(chemin, nom))))
}
const aJour =
  existsSync(CONSTRUCTION) && statSync(CONSTRUCTION).mtimeMs > Math.max(...SOURCES.map(plusRecent))

if (!aJour) execFileSync('pnpm', ['construire'], { stdio: 'inherit' })

const env = { ...process.env, PAYLOAD_SECRET: 'secret-des-tests', WRANGLER_HIDE_BANNER: 'true' }

rmSync(DOSSIER_DES_DONNEES, { recursive: true, force: true })
execFileSync('node', ['--import=tsx', 'tests/e2e/preparer-base.ts'], { stdio: 'inherit', env })

const worker = spawn(
  'node',
  [
    'node_modules/wrangler/bin/wrangler.js',
    'dev',
    ...['--port', String(PORT)],
    ...['--persist-to', DOSSIER_DES_DONNEES],
    // Sans adresse officielle, tout serait « caché à Google » et jamais mis en cache.
    ...['--var', `URL_SITE:${ADRESSE}`],
  ],
  { stdio: 'inherit', env },
)
worker.on('exit', (code) => process.exit(code ?? 1))
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => worker.kill(signal))
