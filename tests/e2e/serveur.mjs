/**
 * Prépare le Worker des tests e2e : construction si le code a changé, base neuve, puis démarrage.
 * Lancé par Playwright (playwright.config.ts).
 */
import { execFileSync, spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { existsSync, readdirSync, rmSync, statSync } from 'node:fs'
import path from 'node:path'
import {
  ADRESSE,
  ADRESSE_DES_SERVICES,
  DOSSIER_DES_DONNEES,
  PORT,
  PORT_DES_SERVICES,
} from './reglages.ts'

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

const boite = []
createServer(async (requete, reponse) => {
  let corps = ''
  for await (const morceau of requete) corps += morceau
  const repondre = (contenu) => reponse.end(JSON.stringify(contenu))
  if (requete.url === '/boite') return repondre(boite)
  if (requete.url === '/emails') return repondre({ id: boite.push(JSON.parse(corps)) })
  return repondre({ success: JSON.parse(corps).response === 'humain' })
}).listen(PORT_DES_SERVICES)

const VARIABLES = {
  // Sans adresse officielle, tout serait « caché à Google » et jamais mis en cache.
  URL_SITE: ADRESSE,
  RESEND_URL: ADRESSE_DES_SERVICES,
  RESEND_API_KEY: 'cle-des-tests',
  EMAIL_EXPEDITEUR: 'reservation@exemple.re',
  TURNSTILE_URL: ADRESSE_DES_SERVICES,
  TURNSTILE_CLE: '1x00000000000000000000AA',
  TURNSTILE_SECRET: 'secret-des-tests',
}

const worker = spawn(
  'node',
  [
    'node_modules/wrangler/bin/wrangler.js',
    'dev',
    ...['--port', String(PORT)],
    ...['--persist-to', DOSSIER_DES_DONNEES],
    ...Object.entries(VARIABLES).flatMap(([nom, valeur]) => ['--var', `${nom}:${valeur}`]),
  ],
  { stdio: 'inherit', env },
)
worker.on('exit', (code) => process.exit(code ?? 1))
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => worker.kill(signal))
