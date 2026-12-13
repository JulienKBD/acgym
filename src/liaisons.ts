import { getCloudflareContext } from '@opennextjs/cloudflare'

/** Ce que Cloudflare met à disposition du code : base de données, fichiers, redimensionnement. */
export type Liaisons = Pick<Cloudflare.Env, 'D1' | 'R2' | 'IMAGES'>

export const dansLeWorker = () => globalThis.navigator?.userAgent === 'Cloudflare-Workers'

/**
 * Trouve la base et le stockage selon l'endroit où tourne le code : dans le Worker, pendant
 * `next build`, ou sur un ordinateur (`pnpm dev`, `pnpm payload …`).
 */
export async function obtenirLiaisons(): Promise<Liaisons> {
  if (dansLeWorker()) {
    const { env } = await getCloudflareContext({ async: true })
    // OpenNext déclare IMAGES facultatif ; wrangler.jsonc le fournit toujours.
    return env as Cloudflare.Env
  }
  if (process.env.NEXT_PHASE === 'phase-production-build') {
    return liaisonsInterdites
  }
  return liaisonsDeWrangler()
}

/**
 * Le build ne lit jamais la base (docs/architecture.md, décision 1). Toute tentative échoue avec un
 * message clair, au lieu de bloquer les processus de build entre eux.
 */
const interdire = (nom: string) =>
  new Proxy(
    {},
    {
      get(_cible, propriete) {
        // Payload et Drizzle inspectent l'objet au chargement : seuls les vrais accès échouent.
        if (typeof propriete === 'symbol' || propriete === 'then') return undefined
        throw new Error(
          `Accès à ${nom}.${propriete} pendant le build. La page doit être rendue à la demande : voir docs/architecture.md, décision 1.`,
        )
      },
    },
  )

const liaisonsInterdites = {
  D1: interdire('D1'),
  R2: interdire('R2'),
  IMAGES: interdire('IMAGES'),
} as Liaisons

async function liaisonsDeWrangler(): Promise<Liaisons> {
  // Le nom est masqué pour que le bundler n'embarque pas Wrangler dans le Worker. La forme compte :
  // une simple concaténation est simplifiée par le minificateur, et Wrangler revient dans le Worker.
  const wrangler = (await import(
    /* webpackIgnore: true */ '__wrangler'.replaceAll('_', '')
  )) as typeof import('wrangler')
  const { CONFIG_WRANGLER, DOSSIER_DES_DONNEES } = process.env
  const { env } = await wrangler.getPlatformProxy<Cloudflare.Env>({
    configPath: CONFIG_WRANGLER,
    remoteBindings: Boolean(CONFIG_WRANGLER),
    // Pour essayer quelque chose sur une autre base locale que celle de `pnpm dev`.
    ...(DOSSIER_DES_DONNEES ? { persist: { path: DOSSIER_DES_DONNEES } } : {}),
  })
  return env
}
