/**
 * Remplace Next.js + Payload derrière la porte d'entrée. Renvoie le même genre de réponses que le
 * vrai moteur (relevées sur une construction réelle), en-têtes gênants compris.
 */
const html = (corps: string, requete: Request) => {
  const nonce = /'nonce-([^']+)'/.exec(requete.headers.get('Content-Security-Policy') ?? '')?.[1]
  const attribut = nonce ? ` nonce="${nonce}"` : ''
  return `<!DOCTYPE html><html lang="fr"><head><meta charSet="utf-8"/>
<link rel="preload" as="script" fetchPriority="low" href="/_next/static/chunks/webpack-97.js"/>
<link rel="preload" href="/_next/static/media/anton.woff2" as="font" crossorigin="" type="font/woff2"/>
<link rel="stylesheet" href="/_next/static/css/site.css"/>
<style>.bouton{color:#0a0a0b}</style>
<script src="/_next/static/chunks/main-app-26.js" async=""${attribut}></script>
<script type="application/ld+json">{"@type":"ExerciseGym"}</script>
<script type="module" src="/js/essai.js"></script>
<script defer src="https://static.cloudflareinsights.com/beacon.min.js"></script>
</head><body>${corps}
<script src="/_next/static/chunks/webpack-97.js" id="_R_" async=""${attribut}></script>
<script${attribut}>(self.__next_f=self.__next_f||[]).push([0])</script>
</body></html>`
}

const enTetesDeNext = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'private, no-cache, no-store, max-age=0, must-revalidate',
  Vary: 'Sec-CH-Prefers-Color-Scheme, RSC, Next-Router-State-Tree',
  'Accept-CH': 'Sec-CH-Prefers-Color-Scheme',
  'Critical-CH': 'Sec-CH-Prefers-Color-Scheme',
  'X-Powered-By': 'Next.js, Payload',
  'x-nextjs-cache': 'MISS',
  'Set-Cookie': 'trace=1',
}

const recu = (requete: Request) => ({
  adresse: requete.url,
  methode: requete.method,
  entetes: Object.fromEntries(requete.headers),
})

export default {
  async fetch(requete: Request): Promise<Response> {
    const { pathname } = new URL(requete.url)

    if (pathname === '/plante') throw new Error('panne simulée')
    if (pathname === '/erreur') {
      return new Response(html('<h1>Erreur</h1>', requete), { status: 500, headers: enTetesDeNext })
    }
    if (pathname === '/inconnue') {
      // Next.js laisse à son JavaScript le soin d'afficher le contenu.
      return new Response(html('', requete), { status: 404, headers: enTetesDeNext })
    }
    if (pathname === '/introuvable') {
      return new Response(html('<h1>Pas de page ici</h1>', requete), { headers: enTetesDeNext })
    }
    if (pathname === '/ancienne') {
      return new Response(null, { status: 308, headers: { Location: '/formules' } })
    }
    if (pathname === '/recu' || pathname === '/admin/recu') {
      return Response.json(recu(requete), { headers: { 'Set-Cookie': 'trace=1' } })
    }
    if (pathname.startsWith('/api/') || pathname.startsWith('/actions/')) {
      // Comme l'API de Payload : aucun en-tête de cache.
      return Response.json({ docs: ['donnée privée'], recu: recu(requete) })
    }
    if (pathname.startsWith('/images/')) {
      return pathname.includes('absente')
        ? new Response('Image introuvable', { status: 404 })
        : new Response('octets', {
            headers: {
              'Content-Type': 'image/avif',
              'Cache-Control': 'public, max-age=31536000, immutable',
            },
          })
    }
    return new Response(html('<h1>AC GYM</h1>', requete), { headers: enTetesDeNext })
  },
}
