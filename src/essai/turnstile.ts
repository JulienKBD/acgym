import { estLocale } from '../porte/acces'

const ATTENTE = 5_000
/** Longueur maximale annoncée par Cloudflare. */
const JETON_MAX = 2048

/** Vrai si Cloudflare confirme qu'un humain a rempli le formulaire. Dans le doute, faux. */
export async function verifierTurnstile(jeton: unknown, adresse: string): Promise<boolean> {
  const { TURNSTILE_SECRET, TURNSTILE_URL } = process.env
  if (!TURNSTILE_SECRET) {
    if (estLocale(adresse)) return true
    signaler('TURNSTILE_SECRET manque : aucune réservation n’est possible')
    return false
  }
  if (typeof jeton !== 'string' || !jeton || jeton.length > JETON_MAX) return false

  try {
    // `TURNSTILE_URL` : le faux service des tests.
    const reponse = await fetch(
      `${TURNSTILE_URL || 'https://challenges.cloudflare.com'}/turnstile/v0/siteverify`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret: TURNSTILE_SECRET, response: jeton }),
        signal: AbortSignal.timeout(ATTENTE),
      },
    )
    return ((await reponse.json()) as { success?: boolean }).success === true
  } catch (erreur) {
    signaler(`Turnstile ne répond pas : ${String(erreur)}`)
    return false
  }
}

const signaler = (msg: string) => console.error(JSON.stringify({ level: 'error', msg }))
