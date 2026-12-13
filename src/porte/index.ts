import moteur from 'moteur-next'
import { traiterRequete } from './requete'

/** Porte d'entrée du Worker (docs/architecture.md). */
export default {
  fetch: (requete, env, ctx) => traiterRequete(requete, env, ctx, moteur),
} satisfies ExportedHandler<CloudflareEnv>
