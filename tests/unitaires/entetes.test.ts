import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { CSP_FERMEE, habiller } from '@/porte/entetes'

/** Les fichiers statiques ne passent pas par la porte d'entrée : Cloudflare applique public/_headers. */
const regles = (chemin: string) => {
  const blocs = readFileSync('public/_headers', 'utf8').split(/\n(?=\/)/)
  const bloc = blocs.find((texte) => texte.trim().startsWith(`${chemin}\n`)) ?? ''
  return new Headers(
    bloc
      .split('\n')
      .filter((ligne) => /^\s+\S+:/.test(ligne))
      .map((ligne): [string, string] => {
        const separation = ligne.indexOf(':')
        return [ligne.slice(0, separation).trim(), ligne.slice(separation + 1).trim()]
      }),
  )
}

test('les fichiers statiques portent les mêmes protections que le reste du site', () => {
  const site = habiller(new Response(), { csp: CSP_FERMEE }).headers
  const statiques = regles('/*')

  for (const nom of [
    'Strict-Transport-Security',
    'X-Content-Type-Options',
    'Referrer-Policy',
    'Cross-Origin-Resource-Policy',
    'Permissions-Policy',
  ]) {
    expect(statiques.get(nom), nom).toBe(site.get(nom))
  }
})

// OpenNext ajoute « Content-Encoding: identity » : Cloudflare croirait la page déjà compressée.
test('la compression est laissée à Cloudflare', () => {
  const brute = new Response('page', { headers: { 'Content-Encoding': 'identity' } })
  expect(habiller(brute, { csp: CSP_FERMEE }).headers.get('Content-Encoding')).toBeNull()
})

test.each(['/_next/static/*', '/js/*'])('%s : nom unique par version, gardé un an', (chemin) => {
  expect(regles(chemin).get('Cache-Control')).toBe('public, max-age=31536000, immutable')
})
