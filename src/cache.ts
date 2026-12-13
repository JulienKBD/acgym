import { getCloudflareContext } from '@opennextjs/cloudflare'
import { etiquetteDePhoto } from './images/servir'
import { dansLeWorker } from './liaisons'

/** Le cache de Cloudflare placé devant le Worker. Absent en local et dans les tests. */
const cacheDeCloudflare = () => (dansLeWorker() ? getCloudflareContext().ctx.cache : undefined)

export const cacheDuSite = {
  /** Retire une photo de tous les serveurs de Cloudflare. */
  async effacerPhoto(version: string): Promise<void> {
    await cacheDeCloudflare()?.purge({ tags: [etiquetteDePhoto(version)] })
  },
}
