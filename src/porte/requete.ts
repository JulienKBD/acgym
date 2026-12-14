import { verifierAcces } from './acces'
import { classer } from './classement'
import { CSP_FERMEE, cspAdmin, cspPage, EN_TETE_APERCU, habiller } from './entetes'
import { etiquette, sansMoteurNext } from './nettoyage'
import * as secours from './pages-de-secours'

/** Next.js et Payload, tels que construits par OpenNext. */
export type Moteur = {
  fetch(requete: Request, env: CloudflareEnv, ctx: ExecutionContext): Promise<Response>
}

type Contexte = {
  requete: Request
  url: URL
  env: CloudflareEnv
  demander: (requete: Request) => Promise<Response>
}

const PAGES_EN_CACHE = 'public, max-age=60, stale-while-revalidate=2592000'
const REPONSES_COURTES = 'public, max-age=60'
const REDIRECTIONS = 'public, max-age=2592000'

const estLecture = ({ method }: Request) => method === 'GET' || method === 'HEAD'

/** Point de passage unique : chaque réponse du Worker sort d'ici, avec ses en-têtes au propre. */
export async function traiterRequete(
  requete: Request,
  env: CloudflareEnv,
  ctx: ExecutionContext,
  moteur: Moteur,
): Promise<Response> {
  const url = new URL(requete.url)
  const contexte: Contexte = {
    requete,
    url,
    env,
    demander: (interne) => moteur.fetch(interne, env, ctx),
  }

  try {
    if (estVarianteDe(url, env.URL_SITE)) {
      const Location = env.URL_SITE + url.pathname + url.search
      return habiller(new Response(null, { status: 301, headers: { Location } }), {
        csp: CSP_FERMEE,
      })
    }
    switch (classer(url)) {
      case 'page':
        return await repondrePage(contexte)
      case 'admin':
        return await repondreAdmin(contexte)
      case 'action':
        return await repondreAction(contexte)
      case 'image':
        return await repondreImage(contexte)
      case 'interdit':
        return await secours.introuvable()
    }
  } catch (erreur) {
    const { message, stack } = erreur instanceof Error ? erreur : new Error(String(erreur))
    console.error(
      JSON.stringify({ level: 'error', msg: message, chemin: url.pathname, trace: stack }),
    )
    return secours.enPanne()
  }
}

/** « http:// » ou « www. » devant notre nom : même site, mais pas l'adresse officielle. */
function estVarianteDe(url: URL, officielle: string): boolean {
  if (!officielle || url.origin === officielle) return false
  return url.hostname.replace(/^www\./, '') === new URL(officielle).hostname
}

async function repondrePage({ requete, url, env, demander }: Contexte): Promise<Response> {
  if (!estLecture(requete)) return secours.methodeRefusee()

  const apercu = url.searchParams.get('apercu') === '1'
  // Le cache ignore le nom de domaine : seule l'adresse officielle a le droit de le remplir.
  const officiel = !env.URL_SITE || url.origin === env.URL_SITE
  const indexable = !apercu && url.origin === env.URL_SITE
  const enCache = !apercu && officiel

  // Facebook ajoute « ?fbclid=… », différent à chaque clic. Sans ce renvoi vers l'adresse nue, chacun
  // de ces visiteurs attendrait un calcul complet de la page, alors qu'elle est déjà en cache.
  if (url.search && !apercu) {
    return habiller(new Response(null, { status: 301, headers: { Location: url.pathname } }), {
      csp: CSP_FERMEE,
      cachePublic: enCache ? REDIRECTIONS : undefined,
    })
  }

  const reponse = await demander(
    apercu ? demandeApercu(requete) : demandeAnonyme(url.origin + url.pathname, url.host),
  )

  if (reponse.status !== 200) {
    return repondreAutreStatut(reponse, { enCache, indexable })
  }

  const estHtml = reponse.headers.get('Content-Type')?.startsWith('text/html')
  const { html, empreintesDesStyles } = estHtml
    ? await sansMoteurNext(reponse)
    : { html: await reponse.text(), empreintesDesStyles: [] }

  const habillage = {
    csp: cspPage(empreintesDesStyles),
    cachePublic: enCache ? PAGES_EN_CACHE : undefined,
    indexable,
  }
  const entetes = new Headers(reponse.headers)
  const ETag = await etiquette(html)
  entetes.set('ETag', ETag)

  if (enCache && connaitDeja(requete, ETag)) {
    return habiller(new Response(null, { status: 304, headers: entetes }), habillage)
  }
  const corps = requete.method === 'HEAD' ? null : html
  return habiller(new Response(corps, { headers: entetes }), habillage)
}

/** Page introuvable, redirection ou erreur signalée par Next.js. */
async function repondreAutreStatut(
  reponse: Response,
  { enCache, indexable }: { enCache: boolean; indexable: boolean },
): Promise<Response> {
  const { status, headers } = reponse
  const cachePublic = enCache && status < 500 ? REPONSES_COURTES : undefined

  if (!headers.get('Content-Type')?.startsWith('text/html')) {
    return habiller(reponse, { csp: cspPage(), cachePublic, indexable })
  }
  const { html, empreintesDesStyles } = await sansMoteurNext(reponse)
  return habiller(new Response(html, { status, headers }), {
    csp: cspPage(empreintesDesStyles),
    cachePublic,
    indexable,
  })
}

async function repondreAdmin({ requete, url, env, demander }: Contexte): Promise<Response> {
  const verdict = await verifierAcces(requete, env)
  if (verdict === 'non-configure') return secours.accesNonConfigure()
  if (verdict === 'refuse') return secours.accesRefuse()
  if (vientDAilleurs(requete, url)) return secours.autreSiteRefuse()

  // Next.js lit le nonce dans cet en-tête et le pose sur ses propres scripts.
  const csp = cspAdmin(btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))))
  const entetes = new Headers(requete.headers)
  entetes.set('Content-Security-Policy', csp)

  return habiller(await demander(new Request(requete, { headers: entetes })), { csp })
}

async function repondreAction({ requete, url, env, demander }: Contexte): Promise<Response> {
  if (vientDAilleurs(requete, url)) return secours.autreSiteRefuse()

  const limite = url.pathname === '/actions/reserver' ? env.LIMITE_ENVOIS : env.LIMITE_LECTURES
  const { success } = await limite.limit({
    key: requete.headers.get('CF-Connecting-IP') ?? 'inconnu',
  })
  if (!success) return secours.tropDeDemandes()

  // Un formulaire public n'a jamais besoin de savoir qui est connecté au back-office.
  const entetes = new Headers(requete.headers)
  entetes.delete('Cookie')
  entetes.delete('Authorization')

  return habiller(await demander(new Request(requete, { headers: entetes })), { csp: CSP_FERMEE })
}

async function repondreImage({ requete, url, demander }: Contexte): Promise<Response> {
  if (!estLecture(requete)) return secours.methodeRefusee()

  const reponse = await demander(demandeAnonyme(url.origin + url.pathname, url.host))
  const habillee = habiller(reponse, {
    csp: CSP_FERMEE,
    indexable: true,
    cacheNavigateur:
      reponse.status === 200 ? (reponse.headers.get('Cache-Control') ?? undefined) : undefined,
  })
  // Google Images et les réseaux sociaux affichent nos photos depuis leur propre site.
  habillee.headers.set('Cross-Origin-Resource-Policy', 'cross-origin')
  return habillee
}

/**
 * La réponse sera gardée pour tous les visiteurs : le moteur ne reçoit donc que l'adresse. Ni cookie,
 * ni langue, ni en-tête interne de Next.js (« RSC »…) ne peut changer ce qui entre dans le cache.
 */
const demandeAnonyme = (adresse: string, host: string) =>
  new Request(adresse, { headers: { Accept: 'text/html', Host: host } })

/** Aperçu avant publication : la session de l'équipe est utile, la navigation interne de Next non. */
function demandeApercu(requete: Request): Request {
  const entetes = new Headers(requete.headers)
  for (const nom of [...entetes.keys()]) {
    if (nom === 'rsc' || nom.startsWith('next-') || nom.startsWith('x-middleware-')) {
      entetes.delete(nom)
    }
  }
  entetes.set(EN_TETE_APERCU, '1')
  return new Request(requete.url, { headers: entetes })
}

/** Un navigateur annonce toujours d'où vient une modification. Venue d'un autre site : refusée (CSRF). */
function vientDAilleurs(requete: Request, url: URL): boolean {
  if (estLecture(requete) || requete.method === 'OPTIONS') return false
  const origine = requete.headers.get('Origin')
  if (origine !== null) return origine !== url.origin
  const provenance = requete.headers.get('Sec-Fetch-Site')
  return provenance !== null && provenance !== 'same-origin' && provenance !== 'none'
}

/** Cloudflare affaiblit parfois l'étiquette (« W/ ») en compressant la réponse. */
const connaitDeja = (requete: Request, etiquetteActuelle: string) =>
  (requete.headers.get('If-None-Match') ?? '')
    .split(',')
    .some((connue) => connue.trim().replace(/^W\//, '') === etiquetteActuelle)
