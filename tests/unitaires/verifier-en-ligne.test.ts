import { createServer, type RequestListener } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, expect, test } from 'vitest'
import { verifierSite } from '../../scripts/verifier-en-ligne'

const fermetures: (() => void)[] = []
afterEach(() => {
  for (const fermer of fermetures.splice(0)) fermer()
})

const PROTECTIONS = {
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
  'Content-Security-Policy':
    "default-src 'none'; script-src 'self' https://challenges.cloudflare.com https://static.cloudflareinsights.com/beacon.min.js; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=()',
}

const FORMULAIRE = '<form data-essai="true" data-cle="0x4AAA"></form>'

/** Un vrai petit site sur cette machine. Par défaut, il répond comme le nôtre. */
async function ouvrirSite(particularites: Record<string, RequestListener> = {}) {
  const serveur = createServer((requete, reponse) => {
    const chemin = requete.url ?? ''
    if (particularites[chemin]) return particularites[chemin](requete, reponse)
    if (chemin === '/essai') return void reponse.writeHead(200).end(FORMULAIRE)
    const status = { '/': 200, '/admin': 503, '/api/utilisateurs': 403 }[chemin] ?? 404
    reponse.writeHead(status, PROTECTIONS).end()
  })
  await new Promise<void>((pret) => serveur.listen(0, '127.0.0.1', pret))
  fermetures.push(() => serveur.close())
  return `http://127.0.0.1:${(serveur.address() as AddressInfo).port}`
}

test('un site bien réglé passe toutes les vérifications', async () => {
  expect(await verifierSite(await ouvrirSite())).toEqual([])
})

test('signale une page d’accueil en panne', async () => {
  const site = await ouvrirSite({ '/': (_, reponse) => reponse.writeHead(500, PROTECTIONS).end() })
  expect(await verifierSite(site)).toEqual(['/ répond 500 au lieu de 200'])
})

test('signale chaque protection manquante', async () => {
  const site = await ouvrirSite({ '/': (_, reponse) => reponse.writeHead(200).end() })
  const problemes = await verifierSite(site)
  expect(problemes).toHaveLength(Object.keys(PROTECTIONS).length)
  expect(problemes[0]).toMatch(/strict-transport-security/)
})

test('signale une CSP qui laisse passer des scripts en ligne', async () => {
  const faible = { ...PROTECTIONS, 'Content-Security-Policy': "script-src 'self' 'unsafe-inline'" }
  const site = await ouvrirSite({ '/': (_, reponse) => reponse.writeHead(200, faible).end() })
  expect(await verifierSite(site)).toEqual([expect.stringMatching(/content-security-policy/)])
})

test.each([
  ['affiché', (_: unknown, reponse: Parameters<RequestListener>[1]) => reponse.writeHead(200)],
  [
    'qui propose sa propre page de connexion',
    (_: unknown, reponse: Parameters<RequestListener>[1]) =>
      reponse.writeHead(307, { Location: '/admin/login' }),
  ],
])('signale un back-office %s sans passer par Cloudflare Access', async (_, repondre) => {
  const site = await ouvrirSite({
    '/admin': (requete, reponse) => repondre(requete, reponse).end(),
  })
  expect(await verifierSite(site)).toEqual([expect.stringMatching(/^\/admin .*Cloudflare Access/)])
})

test('accepte la redirection vers la page de connexion de Cloudflare Access', async () => {
  const Location = 'https://acgym.cloudflareaccess.com/cdn-cgi/access/login/acgym.re'
  const site = await ouvrirSite({
    '/admin': (_, reponse) => reponse.writeHead(302, { Location }).end(),
  })
  expect(await verifierSite(site)).toEqual([])
})

test('signale des comptes lisibles par tous', async () => {
  const site = await ouvrirSite({
    '/api/utilisateurs': (_, reponse) => reponse.writeHead(200, PROTECTIONS).end('{"docs":[]}'),
  })
  expect(await verifierSite(site)).toEqual(['/api/utilisateurs répond 200 : des données fuient'])
})

test('signale un formulaire d’essai sans Turnstile : toute réservation serait refusée', async () => {
  const site = await ouvrirSite({
    '/essai': (_, reponse) => reponse.writeHead(200).end('<form data-essai="true"></form>'),
  })
  expect(await verifierSite(site)).toEqual([expect.stringMatching(/^\/essai .*TURNSTILE_CLE/)])
})
