/**
 * Lance une commande du projet sur les données en ligne, au lieu de la base de cet ordinateur :
 *
 *   pnpm en-ligne production migrer
 *
 * `production` vise les données du club, `apercu` celles des aperçus de pull requests.
 */
import { spawnSync } from 'node:child_process'
import { rmSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { experimental_readRawConfig } from 'wrangler'

type Config = ReturnType<typeof experimental_readRawConfig>['rawConfig']
const CIBLES = ['production', 'apercu'] as const
type Cible = (typeof CIBLES)[number]

const PAS_ENCORE_CREEE = /^[0-]*$/

/** La même configuration, dont chaque ressource est marquée « en ligne ». */
export function configEnLigne(config: Config, cible: Cible) {
  const {
    d1_databases = [],
    r2_buckets = [],
    images,
  } = (cible === 'apercu' ? config.previews : config) ?? {}

  for (const { database_name, database_id = '' } of d1_databases) {
    if (PAS_ENCORE_CREEE.test(database_id)) {
      throw new Error(
        `La base « ${database_name} » n'a pas encore d'identifiant dans wrangler.jsonc : voir docs/exploitation.md.`,
      )
    }
  }
  return {
    name: config.name,
    compatibility_date: config.compatibility_date,
    compatibility_flags: config.compatibility_flags,
    d1_databases: d1_databases.map((base) => ({ ...base, remote: true })),
    r2_buckets: r2_buckets.map((stockage) => ({ ...stockage, remote: true })),
    ...(images && { images: { ...images, remote: true } }),
  }
}

function lancer([cible, ...commande]: string[]) {
  if (!CIBLES.includes(cible as Cible) || commande.length === 0) {
    console.error('Usage : pnpm en-ligne production|apercu <commande du package.json>')
    return 1
  }
  const { rawConfig } = experimental_readRawConfig({ config: 'wrangler.jsonc' })
  const config = configEnLigne(rawConfig, cible as Cible)
  const fichier = `wrangler.en-ligne-${cible}.json`

  console.log(`Données utilisées : ${config.d1_databases[0]?.database_name}, EN LIGNE (${cible})`)
  writeFileSync(fichier, JSON.stringify(config))
  try {
    const { status } = spawnSync('pnpm', ['run', ...commande], {
      stdio: 'inherit',
      env: { ...process.env, CONFIG_WRANGLER: fichier, DONNEES: cible },
    })
    return status ?? 1
  } finally {
    rmSync(fichier)
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exitCode = lancer(process.argv.slice(2))
}
