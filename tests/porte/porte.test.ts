import { describe, expect, test } from 'vitest'
import { avecLaPorte } from './harnais'

const CACHE_DES_PAGES = 'public, max-age=60, stale-while-revalidate=2592000'
const SITE = 'https://acgym.re'

const demander = avecLaPorte({ URL_SITE: SITE, ACCESS_EQUIPE: 'acgym', ACCESS_AUDIENCE: 'app' })

const directives = (reponse: Response) =>
  Object.fromEntries(
    (reponse.headers.get('Content-Security-Policy') ?? '').split(';').map((directive) => {
      const [nom, ...valeurs] = directive.trim().split(/\s+/)
      return [nom, valeurs.join(' ')]
    }),
  )

describe('pages publiques', () => {
  test('gardées par le cache de Cloudflare, jamais par le navigateur', async () => {
    const reponse = await demander(`${SITE}/formules`)

    expect(reponse.status).toBe(200)
    expect(reponse.headers.get('Cloudflare-CDN-Cache-Control')).toBe(CACHE_DES_PAGES)
    expect(reponse.headers.get('Cache-Control')).toBe('public, max-age=0')
    expect(reponse.headers.get('Cache-Tag')).toBe('site')
    expect(reponse.headers.get('Vary')).toBeNull()
    expect(reponse.headers.get('Set-Cookie')).toBeNull()
  })

  test('livrées sans le moteur JavaScript de Next.js', async () => {
    const page = await (await demander(`${SITE}/formules`)).text()

    expect(page).not.toContain('/_next/static/chunks/')
    expect(page).not.toContain('__next_f')
  })

  test('gardent leur contenu, leurs styles, leurs données pour Google et nos propres scripts', async () => {
    const page = await (await demander(`${SITE}/formules`)).text()

    expect(page).toContain('<h1>AC GYM</h1>')
    expect(page).toContain('href="/_next/static/css/site.css"')
    expect(page).toContain('href="/_next/static/media/anton.woff2"')
    expect(page).toContain('<script type="application/ld+json">{"@type":"ExerciseGym"}</script>')
    expect(page).toContain('<script type="module" src="/js/essai.js"></script>')
  })

  test('le contenu ne dépend que de l’adresse : rien du visiteur n’atteint le moteur', async () => {
    const reponse = await demander(`${SITE}/recu`, {
      headers: {
        RSC: '1',
        'Next-Router-Prefetch': '1',
        'Next-Action': 'abc',
        'X-Middleware-Subrequest': 'middleware',
        Cookie: 'payload-token=secret',
        Authorization: 'JWT secret',
        'User-Agent': 'Navigateur du visiteur',
        'Accept-Language': 'en',
      },
    })
    const recu = (await reponse.json()) as { adresse: string; entetes: Record<string, string> }

    expect(recu.adresse).toBe(`${SITE}/recu`)
    expect(Object.keys(recu.entetes).sort()).toEqual(['accept', 'host'])
  })

  test('un lien partagé sur Facebook (?fbclid=…) est ramené à l’adresse nue, sans réveiller Next.js', async () => {
    // Le faux moteur plante sur cette adresse : s'il était appelé, la réponse serait une erreur 500.
    const reponse = await demander(`${SITE}/plante?fbclid=abc&utm_source=insta`)

    expect(reponse.status).toBe(301)
    expect(reponse.headers.get('Location')).toBe('/plante')
    expect(reponse.headers.get('Cloudflare-CDN-Cache-Control')).toBe('public, max-age=2592000')
    expect(reponse.headers.get('Cache-Control')).toBe('public, max-age=0')
  })

  test('aucun script en ligne autorisé, et pas de « unsafe-inline » pour les styles non plus', async () => {
    const csp = directives(await demander(`${SITE}/formules`))

    expect(csp['script-src']).toBe(
      "'self' https://challenges.cloudflare.com https://static.cloudflareinsights.com/beacon.min.js",
    )
    expect(csp['connect-src']).toBe("'self' https://cloudflareinsights.com/cdn-cgi/rum")
    expect(csp['style-src']).toMatch(/^'self' 'sha256-[A-Za-z0-9+/]{43}='$/)
    expect(csp['default-src']).toBe("'none'")
    expect(csp['object-src']).toBe("'none'")
    expect(csp['base-uri']).toBe("'none'")
    expect(csp['form-action']).toBe("'self'")
    expect(csp['frame-ancestors']).toBe("'none'")
  })

  test('le script de mesure d’audience passe, celui de Next.js non', async () => {
    const page = await (await demander(`${SITE}/formules`)).text()
    expect(page).toContain('https://static.cloudflareinsights.com/beacon.min.js')
    expect(page).not.toContain('/_next/static/chunks/')
  })

  test('une page inchangée n’est pas renvoyée (304)', async () => {
    const premiere = await demander(`${SITE}/formules`)
    const empreinte = premiere.headers.get('ETag') ?? ''
    const seconde = await demander(`${SITE}/formules`, { headers: { 'If-None-Match': empreinte } })

    expect(empreinte).toMatch(/^"[\w-]{20,}"$/)
    expect(seconde.status).toBe(304)
    expect(await seconde.text()).toBe('')
    expect(seconde.headers.get('Cloudflare-CDN-Cache-Control')).toBe(CACHE_DES_PAGES)
  })

  test('HEAD répond comme GET, sans contenu', async () => {
    const reponse = await demander(`${SITE}/formules`, { method: 'HEAD' })

    expect(reponse.status).toBe(200)
    expect(await reponse.text()).toBe('')
  })

  test('l’aperçu avant publication garde la session et n’est jamais mis en cache', async () => {
    const reponse = await demander(`${SITE}/recu?apercu=1`, {
      headers: { Cookie: 'payload-token=secret' },
    })
    const recu = (await reponse.clone().json()) as {
      adresse: string
      entetes: Record<string, string>
    }

    expect(recu.adresse).toBe(`${SITE}/recu?apercu=1`)
    expect(recu.entetes.cookie).toBe('payload-token=secret')
    expect(recu.entetes['x-apercu']).toBe('1')
    expect(reponse.headers.get('Cache-Control')).toBe('private, no-store')
    expect(reponse.headers.get('Cloudflare-CDN-Cache-Control')).toBeNull()
    expect(reponse.headers.get('X-Robots-Tag')).toBe('noindex, nofollow')
  })

  test('un visiteur ne peut pas demander l’aperçu dans le dos du cache', async () => {
    const reponse = await demander(`${SITE}/recu`, {
      headers: { 'x-apercu': '1', Cookie: 'payload-token=secret' },
    })
    const recu = (await reponse.json()) as { entetes: Record<string, string> }

    expect(Object.keys(recu.entetes)).not.toContain('x-apercu')
    expect(Object.keys(recu.entetes)).not.toContain('cookie')
  })

  test('une page introuvable est gardée une minute', async () => {
    const reponse = await demander(`${SITE}/inconnue`)

    expect(reponse.status).toBe(404)
    expect(reponse.headers.get('Cloudflare-CDN-Cache-Control')).toBe('public, max-age=60')
    expect(reponse.headers.get('Cache-Tag')).toBe('site')
  })

  test.each([
    ['/hello-world/', '/conseils'],
    ['/category/uncategorized/', '/conseils'],
    ['/author/cabinettaochyconsulting-fr/', '/'],
    ['/feed/', '/conseils'],
    ['/comments/feed/', '/conseils'],
    ['/wp-sitemap.xml', '/sitemap.xml'],
  ])('ancienne adresse du site WordPress : %s mène à %s', async (ancienne, nouvelle) => {
    const reponse = await demander(SITE + ancienne)
    expect(reponse.status).toBe(301)
    expect(reponse.headers.get('Location')).toBe(nouvelle)
  })

  test.each(['/inconnue', '/introuvable'])(
    '%s montre la page du site prévue pour ça, avec le bon statut',
    async (chemin) => {
      const reponse = await demander(SITE + chemin)
      expect(reponse.status).toBe(404)
      expect(await reponse.text()).toContain('Pas de page ici')
    },
  )

  test('une redirection garde son adresse d’arrivée', async () => {
    const reponse = await demander(`${SITE}/ancienne`)

    expect(reponse.status).toBe(308)
    expect(reponse.headers.get('Location')).toBe('/formules')
    expect(reponse.headers.get('Cloudflare-CDN-Cache-Control')).toBe('public, max-age=60')
  })

  test.each(['/erreur', '/plante'])('une panne (%s) n’est jamais mise en cache', async (chemin) => {
    const reponse = await demander(`${SITE}${chemin}`)

    expect(reponse.status).toBe(500)
    expect(reponse.headers.get('Cache-Control')).toBe('private, no-store')
    expect(reponse.headers.get('Cloudflare-CDN-Cache-Control')).toBeNull()
  })

  test('une panne affiche un message utile, pas le détail technique', async () => {
    const page = await (await demander(`${SITE}/plante`)).text()

    expect(page).toContain('lang="fr"')
    expect(page).toContain('Réessaie dans un instant')
    expect(page).not.toContain('panne simulée')
  })

  test.each(['POST', 'PUT', 'DELETE'])('%s sur une page est refusé', async (method) => {
    const reponse = await demander(`${SITE}/formules`, { method })

    expect(reponse.status).toBe(405)
    expect(reponse.headers.get('Allow')).toBe('GET, HEAD')
  })
})

describe('nom de domaine', () => {
  test('le site officiel est visible dans Google', async () => {
    expect((await demander(`${SITE}/`)).headers.get('X-Robots-Tag')).toBeNull()
  })

  // Le cache de Cloudflare ignore le nom de domaine : une page « noindex » demandée par l'adresse
  // technique serait ensuite servie sur acgym.re, et le site disparaîtrait de Google.
  test('une autre adresse du même site est cachée à Google et n’entre pas dans le cache', async () => {
    const reponse = await demander('https://acgym.exemple.workers.dev/')

    expect(reponse.headers.get('X-Robots-Tag')).toBe('noindex, nofollow')
    expect(reponse.headers.get('Cache-Control')).toBe('private, no-store')
    expect(reponse.headers.get('Cloudflare-CDN-Cache-Control')).toBeNull()
  })

  test.each(['http://acgym.re', 'http://www.acgym.re', 'https://www.acgym.re'])(
    '%s renvoie vers l’adresse officielle, en gardant la page demandée',
    async (variante) => {
      const reponse = await demander(`${variante}/formules?utm_source=insta`)

      expect(reponse.status).toBe(301)
      expect(reponse.headers.get('Location')).toBe(`${SITE}/formules?utm_source=insta`)
    },
  )
})

describe('admin et API du back-office', () => {
  test('sans passer par Cloudflare Access : refusé', async () => {
    for (const chemin of ['/admin', '/admin/recu', '/api/demandes-essai']) {
      const reponse = await demander(`${SITE}${chemin}`)
      expect(reponse.status).toBe(403)
      expect(await reponse.text()).not.toContain('donnée privée')
    }
  })

  test('en local, une réponse d’API sans consigne de cache devient privée', async () => {
    const reponse = await demander('https://localhost/api/demandes-essai')

    expect(reponse.status).toBe(200)
    expect(reponse.headers.get('Cache-Control')).toBe('private, no-store')
    expect(reponse.headers.get('Cloudflare-CDN-Cache-Control')).toBeNull()
  })

  test('chaque page d’admin reçoit un nonce neuf, que Next.js applique à ses scripts', async () => {
    const pages = await Promise.all([
      demander('https://localhost/admin'),
      demander('https://localhost/admin'),
    ])
    const nonces = await Promise.all(
      pages.map(async (page) => {
        const regle = directives(page)['script-src'] ?? ''
        const nonce = /'nonce-([^']+)'/.exec(regle)?.[1] ?? ''
        expect(regle).toBe(`'self' 'nonce-${nonce}' 'strict-dynamic'`)
        expect(await page.text()).toContain(`<script nonce="${nonce}">`)
        return nonce
      }),
    )

    expect(nonces[0]).toMatch(/^[A-Za-z0-9+/]{22}==$/)
    expect(nonces[0]).not.toBe(nonces[1])
  })

  test('un autre site ne peut pas déclencher une modification (CSRF)', async () => {
    const modifier = (entetes: Record<string, string>) =>
      demander('https://localhost/api/medias', { method: 'POST', headers: entetes })

    expect((await modifier({ Origin: 'https://pirate.re' })).status).toBe(403)
    expect((await modifier({ Origin: 'null' })).status).toBe(403)
    expect((await modifier({ 'Sec-Fetch-Site': 'cross-site' })).status).toBe(403)
    expect((await modifier({ Origin: 'https://localhost' })).status).toBe(200)
  })
})

describe('admin sans Cloudflare Access configuré', () => {
  const sansAccess = avecLaPorte({ URL_SITE: SITE })

  test('reste fermé et explique quoi faire', async () => {
    const reponse = await sansAccess(`${SITE}/admin`)
    const page = await reponse.text()

    expect(reponse.status).toBe(503)
    expect(page).toContain('Cloudflare Access')
    expect(page).toContain('docs/exploitation.md')
  })
})

describe('limitation de débit des formulaires', () => {
  const visiteur = (ip: string, chemin: string, method: string) =>
    demander(`${SITE}/actions/${chemin}`, {
      method,
      headers: { 'CF-Connecting-IP': ip, ...(method === 'POST' ? { Origin: SITE } : {}) },
    }).then(({ status }) => status)
  const plusieurs = async (fois: number, demande: () => Promise<number>) => {
    const statuts: number[] = []
    for (let n = 0; n < fois; n++) statuts.push(await demande())
    return statuts
  }

  test('trop de réservations d’affilée : arrêtées, sans gêner les autres visiteurs', async () => {
    const statuts = await plusieurs(4, () => visiteur('203.0.113.1', 'reserver', 'POST'))
    expect(statuts).toEqual([200, 200, 200, 429])
    expect(await visiteur('203.0.113.2', 'reserver', 'POST')).toBe(200)
    // Elle peut toujours revoir les créneaux.
    expect(await visiteur('203.0.113.1', 'creneaux', 'GET')).toBe(200)
  })

  test('les messages aussi', async () => {
    const statuts = await plusieurs(4, () => visiteur('203.0.113.4', 'contact', 'POST'))
    expect(statuts).toEqual([200, 200, 200, 429])
  })

  test('les lectures et les clics ont leur propre limite, plus large', async () => {
    const statuts = await plusieurs(7, () => visiteur('203.0.113.3', 'mesurer', 'POST'))
    expect(statuts).toEqual([200, 200, 200, 200, 200, 200, 429])
  })
})

describe('actions des visiteurs', () => {
  test('jamais en cache, et sans la session de l’équipe', async () => {
    const reponse = await demander(`${SITE}/actions/essai`, {
      method: 'POST',
      headers: { Origin: SITE, Cookie: 'payload-token=secret', Authorization: 'JWT secret' },
      body: '{}',
    })
    const { recu } = (await reponse.clone().json()) as { recu: { entetes: Record<string, string> } }

    expect(reponse.status).toBe(200)
    expect(reponse.headers.get('Cache-Control')).toBe('private, no-store')
    expect(recu.entetes).not.toHaveProperty('cookie')
    expect(recu.entetes).not.toHaveProperty('authorization')
  })

  test('une réponse de données ne peut rien charger, ni envoyer', async () => {
    const reponse = await demander(`${SITE}/actions/essai`)
    expect(directives(reponse)).toMatchObject({
      'default-src': "'none'",
      'base-uri': "'none'",
      'form-action': "'none'",
      'frame-ancestors': "'none'",
    })
  })

  test('refusées quand elles viennent d’un autre site', async () => {
    const reponse = await demander(`${SITE}/actions/essai`, {
      method: 'POST',
      headers: { Origin: 'https://pirate.re' },
    })
    expect(reponse.status).toBe(403)
  })
})

describe('images', () => {
  test('gardées un an, partout', async () => {
    const reponse = await demander(`${SITE}/images/828/3f2a9c1b7d4e/photo.jpg.avif`)
    expect(reponse.headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable')
  })

  test('une image absente n’est pas gardée', async () => {
    const reponse = await demander(`${SITE}/images/828/3f2a9c1b7d4e/absente.jpg.avif`)
    expect(reponse.status).toBe(404)
    expect(reponse.headers.get('Cache-Control')).toBe('private, no-store')
  })
})

describe('partout', () => {
  test.each([
    `${SITE}/`,
    `${SITE}/inconnue`,
    `${SITE}/plante`,
    `${SITE}/admin`,
    `${SITE}/interne/taches/nettoyage`,
    `${SITE}/actions/essai`,
    `${SITE}/images/828/3f2a9c1b7d4e/photo.jpg.avif`,
    'https://localhost/admin',
  ])('en-têtes de sécurité présents, en-têtes bavards absents : %s', async (adresse) => {
    const { headers } = await demander(adresse)

    expect(headers.get('Strict-Transport-Security')).toBe(
      'max-age=63072000; includeSubDomains; preload',
    )
    expect(headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect(headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin')
    expect(headers.get('Permissions-Policy')).toContain('camera=(), ')
    expect(headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'")
    for (const bavard of ['X-Powered-By', 'Accept-CH', 'Critical-CH', 'x-nextjs-cache']) {
      expect(headers.get(bavard)).toBeNull()
    }
  })

  test.each(['/interne/taches/nettoyage', '/api/graphql', '/%61dmin', '/_next/image'])(
    '%s : 404',
    async (chemin) => {
      const reponse = await demander(`${SITE}${chemin}`)
      expect(reponse.status).toBe(404)
      expect(reponse.headers.get('Cache-Control')).toBe('private, no-store')
    },
  )
})
