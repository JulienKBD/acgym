import type { Erreurs, Lecture } from './regles'
import { verifierTurnstile } from './turnstile'

/** Ce que le navigateur reçoit quand un envoi n'a pas abouti. */
export type Refus<Raison extends string = never> =
  { erreurs: Erreurs } | { raison: 'robot' | Raison }

const TAILLE_MAX = 10_000

export const refuser = <Raison extends string>(status: number, refus: Refus<Raison>) =>
  Response.json(refus, { status })

/** Les contrôles communs à tous les formulaires du site. Rend la saisie, ou le refus à renvoyer. */
export async function recevoir<Saisie>(
  requete: Request,
  lireSaisie: (brut: unknown) => Lecture<Saisie>,
): Promise<{ saisie: Saisie } | { refus: Response }> {
  const brut = await lireCorps(requete)
  const lue = lireSaisie(brut)
  if (!lue.ok) return { refus: refuser(422, { erreurs: lue.erreurs }) }

  // « site » est un champ piège, invisible : seul un robot le remplit.
  const { site, jeton } = brut as { site?: unknown; jeton?: unknown }
  if (site || !(await verifierTurnstile(jeton, requete.url))) {
    return { refus: refuser(403, { raison: 'robot' }) }
  }
  return { saisie: lue.saisie }
}

async function lireCorps(requete: Request): Promise<unknown> {
  const texte = await requete.text()
  if (texte.length > TAILLE_MAX) return null
  try {
    return JSON.parse(texte)
  } catch {
    return null
  }
}
