import { getPlatformProxy } from 'wrangler'
import { construireConfig } from '@/contenu/config'

// Chaque fichier de test a sa propre base D1 et son propre stockage R2, neufs et en mémoire.
const cloudflare = await getPlatformProxy<Cloudflare.Env>({
  persist: false,
  remoteBindings: false,
  envFiles: [],
})

export const liaisonsDeTest = cloudflare.env

export const eteindreCloudflare = () => cloudflare.dispose()

// Seules les erreurs s'affichent pendant les tests.
export default Object.assign(await construireConfig(liaisonsDeTest), {
  logger: { options: { level: 'error' } },
})
