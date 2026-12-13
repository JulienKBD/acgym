/**
 * Vérifie que le Worker reste loin des limites de Cloudflare : 64 Mio de code, 1 s de démarrage.
 * À lancer après `pnpm construire`.
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const POIDS_MAX_MIO = 40
const DEMARRAGE_MAX_MS = 700

/** Profil du moteur V8 : à quelle fonction (`samples`) a servi chaque tranche de temps (`timeDeltas`). */
type Profil = {
  nodes: { id: number; callFrame: { functionName: string } }[]
  samples: number[]
  timeDeltas: number[]
}

const dossier = mkdtempSync(path.join(tmpdir(), 'budgets-'))
const wrangler = (...args: string[]) =>
  execFileSync('node', ['node_modules/wrangler/bin/wrangler.js', ...args], {
    stdio: ['ignore', 'ignore', 'inherit'],
    env: { ...process.env, WRANGLER_HIDE_BANNER: 'true', WRANGLER_LOG: 'error' },
  })

try {
  const paquet = path.join(dossier, 'paquet')
  wrangler('deploy', '--dry-run', '--outdir', paquet)
  const octets = readdirSync(paquet)
    .filter((nom) => !nom.endsWith('.map') && nom !== 'README.md')
    .reduce((total, nom) => total + statSync(path.join(paquet, nom)).size, 0)

  const profil = path.join(dossier, 'demarrage.cpuprofile')
  wrangler('check', 'startup', '--outfile', profil)
  const { nodes, samples, timeDeltas } = JSON.parse(readFileSync(profil, 'utf8')) as Profil
  const repos = new Set(
    nodes.filter(({ callFrame }) => callFrame.functionName === '(idle)').map(({ id }) => id),
  )
  const demarrage =
    timeDeltas.reduce((total, duree, i) => (repos.has(samples[i]!) ? total : total + duree), 0) /
    1000

  const mesures = [
    { nom: 'Poids du Worker', valeur: octets / 1024 ** 2, max: POIDS_MAX_MIO, unite: 'Mio' },
    { nom: 'Démarrage (sur cette machine)', valeur: demarrage, max: DEMARRAGE_MAX_MS, unite: 'ms' },
  ]
  for (const { nom, valeur, max, unite } of mesures) {
    const bilan = valeur <= max ? 'ok     ' : 'DÉPASSÉ'
    console.log(`${bilan} ${nom} : ${valeur.toFixed(1)} ${unite} (maximum ${max} ${unite})`)
  }
  if (mesures.some(({ valeur, max }) => valeur > max)) process.exitCode = 1
} finally {
  rmSync(dossier, { recursive: true, force: true })
}
