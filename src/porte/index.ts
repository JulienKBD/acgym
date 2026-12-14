import moteur from 'moteur-next'
import { traiterRequete } from './requete'

/** Porte d'entrée du Worker (docs/architecture.md). */
export default {
  fetch: (requete, env, ctx) => traiterRequete(requete, env, ctx, moteur),

  /** Une erreur ici marque l'exécution comme échouée dans Cloudflare. */
  async scheduled(_declencheur, env, ctx) {
    const origine = env.URL_SITE || 'http://localhost'
    const reponse = await moteur.fetch(
      new Request(`${origine}/interne/nuit`, { method: 'POST' }),
      env,
      ctx,
    )
    if (!reponse.ok) throw new Error(`Tâches de nuit en échec : ${await reponse.text()}`)
  },
} satisfies ExportedHandler<CloudflareEnv>
