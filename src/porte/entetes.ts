/** En-têtes de sécurité posés sur toutes les réponses du Worker. */
const COMMUNS: Record<string, string> = {
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Permissions-Policy': [
    'accelerometer',
    'browsing-topics',
    'camera',
    'display-capture',
    'geolocation',
    'gyroscope',
    'magnetometer',
    'microphone',
    'midi',
    'payment',
    'usb',
  ]
    .map((fonction) => `${fonction}=()`)
    .join(', '),
}

/** Ajoutés par Next.js et Payload. Inutiles au visiteur, parfois nuisibles au cache. */
const A_RETIRER = [
  'Accept-CH',
  'Critical-CH',
  'X-Powered-By',
  'x-nextjs-cache',
  'x-nextjs-prerender',
  'x-nextjs-stale-time',
  'x-opennext',
  // Le contenu est relu et réécrit : c'est à Cloudflare de le compresser.
  'Content-Encoding',
  'Content-Length',
]

const csp = (regles: Record<string, string[]>) =>
  Object.entries(regles)
    .map(([directive, sources]) => `${directive} ${sources.join(' ')}`)
    .join('; ')

const AUCUN = ["'none'"]
const NOUS = ["'self'"]
const TURNSTILE = 'https://challenges.cloudflare.com'
/** Cloudflare Web Analytics : des visites comptées sans cookie. */
export const AUDIENCE = 'https://static.cloudflareinsights.com/beacon.min.js'
const RELEVE_D_AUDIENCE = 'https://cloudflareinsights.com/cdn-cgi/rum'

/** Pages publiques : aucun script en ligne, aucun style en ligne sans empreinte. */
export const cspPage = (empreintesDesStyles: string[] = []) =>
  csp({
    'default-src': AUCUN,
    'script-src': ["'self'", TURNSTILE, AUDIENCE],
    'style-src': ["'self'", ...empreintesDesStyles.map((empreinte) => `'sha256-${empreinte}'`)],
    'img-src': ["'self'", 'data:'],
    'font-src': NOUS,
    'media-src': NOUS,
    'connect-src': ["'self'", RELEVE_D_AUDIENCE],
    'frame-src': [TURNSTILE],
    'manifest-src': NOUS,
    'object-src': AUCUN,
    'base-uri': AUCUN,
    'form-action': NOUS,
    'frame-ancestors': AUCUN,
  })

/**
 * Back-office : seuls les scripts portant le nonce de la requête s'exécutent, et ceux qu'ils chargent.
 * Les styles en ligne restent permis : l'éditeur de texte et les listes de Payload en créent à la volée.
 */
export const cspAdmin = (nonce: string) =>
  csp({
    'default-src': NOUS,
    'script-src': ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'"],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', 'blob:'],
    'font-src': ["'self'", 'data:'],
    'connect-src': NOUS,
    'worker-src': ["'self'", 'blob:'],
    'object-src': AUCUN,
    'base-uri': AUCUN,
    'form-action': NOUS,
    'frame-ancestors': AUCUN,
  })

/** Données et images : rien à exécuter, rien à charger. */
export const CSP_FERMEE = csp({
  'default-src': AUCUN,
  'base-uri': AUCUN,
  'form-action': AUCUN,
  'frame-ancestors': AUCUN,
})

/** Le cache de Cloudflare garde 2 heures une réponse sans consigne : on en donne toujours une. */
export const JAMAIS_EN_CACHE = 'private, no-store'

/** Sert à marquer toutes les pages publiques comme périmées, d'un coup (`src/cache.ts`). */
export const ETIQUETTE_PAGES = 'site'

/** Étiquette d'une photo ou d'une vidéo, pour l'effacer aussi chez Cloudflare quand le club la retire. */
export const etiquetteDeFichier = (version: string) => `fichier-${version}`

/** Dit aux pages que l'adresse se termine par « ?apercu=1 ». Seule la porte le pose. */
export const EN_TETE_APERCU = 'x-apercu'

export type Habillage = {
  csp: string
  /** Consigne pour le cache de Cloudflare. Sans elle, la réponse n'est gardée nulle part. */
  cachePublic?: string
  cacheNavigateur?: string
  indexable?: boolean
}

/** Remet les en-têtes d'une réponse au propre : sécurité, cache, rien de superflu. */
export function habiller(
  reponse: Response,
  { csp, cachePublic, cacheNavigateur, indexable = false }: Habillage,
): Response {
  const entetes = new Headers(reponse.headers)
  for (const nom of A_RETIRER) entetes.delete(nom)
  for (const [nom, valeur] of Object.entries(COMMUNS)) entetes.set(nom, valeur)
  entetes.set('Content-Security-Policy', csp)
  if (!indexable) entetes.set('X-Robots-Tag', 'noindex, nofollow')

  if (cachePublic) {
    // Une réponse gardée pour tous ne dépend de personne.
    entetes.delete('Set-Cookie')
    entetes.delete('Vary')
    entetes.set('Cloudflare-CDN-Cache-Control', cachePublic)
    entetes.set('Cache-Tag', ETIQUETTE_PAGES)
    entetes.set('Cache-Control', cacheNavigateur ?? 'public, max-age=0')
  } else {
    entetes.set('Cache-Control', cacheNavigateur ?? JAMAIS_EN_CACHE)
  }

  return new Response(reponse.body, { status: reponse.status, headers: entetes })
}
