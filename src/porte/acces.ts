import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose'

export type ClesAcces = JWTVerifyGetKey
export type ReglagesAcces = { ACCESS_EQUIPE?: string; ACCESS_AUDIENCE?: string }
export type VerdictAcces = 'ok' | 'refuse' | 'non-configure'

// Un visiteur d'Internet ne peut pas arriver ici avec ce nom : Cloudflare ne route que nos domaines.
const NOMS_LOCAUX = new Set(['localhost', '127.0.0.1', '[::1]'])

export const estLocale = (adresse: string) => NOMS_LOCAUX.has(new URL(adresse).hostname)

let clesDeCloudflare: ClesAcces | undefined

/**
 * Vérifie que la personne est bien passée par Cloudflare Access (code reçu par email).
 *
 * Cloudflare filtre déjà ces adresses. Cette seconde vérification couvre les trous : Access oublié,
 * ou adresse technique (workers.dev) restée ouverte. `ctx.access` ne convient pas ici : il reste vide
 * pour un Worker qui sert des fichiers statiques.
 */
export async function verifierAcces(
  requete: Request,
  { ACCESS_EQUIPE, ACCESS_AUDIENCE }: ReglagesAcces,
  cles?: ClesAcces,
): Promise<VerdictAcces> {
  if (estLocale(requete.url)) return 'ok'
  if (!ACCESS_EQUIPE || !ACCESS_AUDIENCE) return 'non-configure'

  const jeton = requete.headers.get('Cf-Access-Jwt-Assertion')
  if (!jeton) return 'refuse'

  const emetteur = `https://${ACCESS_EQUIPE}.cloudflareaccess.com`
  cles ??= clesDeCloudflare ??= createRemoteJWKSet(new URL('/cdn-cgi/access/certs', emetteur))
  try {
    await jwtVerify(jeton, cles, {
      issuer: emetteur,
      audience: ACCESS_AUDIENCE,
      algorithms: ['RS256'],
    })
    return 'ok'
  } catch (erreur) {
    console.warn(JSON.stringify({ level: 'warn', msg: 'Jeton Access refusé', raison: `${erreur}` }))
    return 'refuse'
  }
}
