/**
 * - `page` : le site public, gardé par le cache de Cloudflare ;
 * - `admin` : le back-office et son API, derrière Cloudflare Access ;
 * - `action` : les formulaires des visiteurs ;
 * - `image` : les photos redimensionnées ;
 * - `video` : les vidéos, par morceaux ;
 * - `interdit` : tâches internes, adresses techniques, adresses déguisées.
 */
export type Genre = 'page' | 'admin' | 'action' | 'image' | 'video' | 'interdit'

/**
 * Écritures détournées d'une adresse : « //admin », « \admin », « %61dmin ». Next.js pourrait les
 * décoder et ouvrir l'admin, alors que la porte les aurait prises pour des pages publiques.
 * Sont visés les doubles barres et tout caractère encodé qui n'a pas besoin de l'être
 * (lettres, chiffres, « . », « / », « % »…). Espaces et accents encodés restent acceptés.
 */
const DEGUISEE = /\/\/|\\|%(?:[01][0-9a-f]|2[5def]|3[0-9]|4[1-9a-f]|5[0-9acf]|6[1-9a-f]|7[0-9aef])/i

const INTERDITE = /^\/(?:interne|_next|cdn-cgi|api\/graphql(?:-playground)?)(?:\/|$)/

const PREFIXES: [string, Genre][] = [
  ['/admin', 'admin'],
  ['/api', 'admin'],
  ['/actions', 'action'],
  ['/images', 'image'],
  ['/videos', 'video'],
]

export function classer({ pathname }: URL): Genre {
  if (DEGUISEE.test(pathname) || INTERDITE.test(pathname)) return 'interdit'
  const trouve = PREFIXES.find(([debut]) => pathname === debut || pathname.startsWith(`${debut}/`))
  return trouve?.[1] ?? 'page'
}
