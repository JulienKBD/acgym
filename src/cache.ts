import { getCloudflareContext } from '@opennextjs/cloudflare'
import { etiquetteDePhoto } from './images/servir'
import { dansLeWorker } from './liaisons'
import { ETIQUETTE_PAGES } from './porte/entetes'

/**
 * Parle au cache de Cloudflare placé devant le Worker. Il n'existe ni en local, ni dans les tests.
 *
 * Au moment de l'appel, ce que l'équipe vient d'enregistrer l'est déjà : un cache qui refuse (trop de
 * demandes d'affilée, par exemple) ne doit donc pas afficher d'erreur. Les pages se corrigent de
 * toute façon en une minute.
 */
async function prevenirLeCache(
  echec: string,
  demande: (cache: CacheContext) => Promise<CachePurgeResult>,
): Promise<void> {
  try {
    const cache = dansLeWorker() ? getCloudflareContext().ctx.cache : undefined
    if (!cache) return
    const { success, errors } = await demande(cache)
    if (!success) throw new Error(JSON.stringify(errors))
  } catch (erreur) {
    console.error(JSON.stringify({ level: 'error', msg: `${echec} : ${String(erreur)}` }))
  }
}

export const cacheDuSite = {
  /** Les pages seront refaites à la prochaine visite. D'ici là, l'ancienne version reste en réserve. */
  perimerPages: () =>
    prevenirLeCache('Pages non rafraîchies', (cache) =>
      cache.invalidate({ tags: [ETIQUETTE_PAGES] }),
    ),

  /** Retire une photo de tous les serveurs de Cloudflare. */
  effacerPhoto: (version: string) =>
    prevenirLeCache('Photo restée en cache', (cache) =>
      cache.purge({ tags: [etiquetteDePhoto(version)] }),
    ),
}
