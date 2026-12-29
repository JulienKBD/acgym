import { CSP_FERMEE, cspPage, habiller } from './entetes'
import { sansMoteurNext } from './nettoyage'

const STYLE = `
:root{color-scheme:dark}
body{margin:0;min-height:100vh;display:grid;place-content:center;gap:1rem;padding:1.5rem;
background:#0a0a0b;color:#f5f5f4;font:1.125rem/1.6 system-ui,sans-serif;max-width:40rem;margin-inline:auto}
h1{margin:0;font-size:2rem;line-height:1.1}p{margin:0;color:#a1a1aa}a{color:#c2804a}
`

/** Page affichée quand Next.js ne peut pas répondre. Elle ne dépend ni de la base, ni du site. */
async function pageDeSecours(status: number, titre: string, message: string): Promise<Response> {
  const { html, empreintesDesStyles } = await sansMoteurNext(
    new Response(`<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titre} · AC GYM</title><style>${STYLE}</style></head>
<body><h1>${titre}</h1><p>${message}</p><p><a href="/">Revenir à l'accueil</a></p></body>
</html>`),
  )
  return habiller(
    new Response(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } }),
    { csp: cspPage(empreintesDesStyles) },
  )
}

export const enPanne = () =>
  pageDeSecours(500, 'Petit souci technique', 'Réessaie dans un instant.')

export const introuvable = () =>
  pageDeSecours(404, 'Page introuvable', "Cette adresse n'existe pas.")

export const accesRefuse = () =>
  pageDeSecours(
    403,
    'Accès réservé',
    "Cette page est réservée à l'équipe du club. Connecte-toi par l'adresse officielle du site.",
  )

export const accesNonConfigure = () =>
  pageDeSecours(
    503,
    'Back-office fermé',
    "Cloudflare Access n'est pas encore configuré. Suis « Protéger le back-office » dans docs/exploitation.md.",
  )

const refus = (status: number, message: string, entetes: Record<string, string> = {}) =>
  habiller(new Response(message, { status, headers: entetes }), { csp: CSP_FERMEE })

export const methodeRefusee = () => refus(405, 'Méthode refusée', { Allow: 'GET, HEAD' })

export const autreSiteRefuse = () => refus(403, "Demande venue d'un autre site : refusée")

export const tropDeDemandes = () =>
  refus(429, 'Trop de demandes. Réessaie dans une minute.', { 'Retry-After': '60' })
