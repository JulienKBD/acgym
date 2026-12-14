import type { Payload } from 'payload'
import { compter } from '../mesures/mesures'
import { prevenir } from './courriels'
import { reserver } from './reserver'
import { lireSaisie, type Erreurs } from './saisie'
import { verifierTurnstile } from './turnstile'

/** Ce que le navigateur reçoit quand la réservation n'a pas abouti. */
export type Refus = { erreurs: Erreurs } | { raison: 'robot' | 'pris' | 'deja' }

const TAILLE_MAX = 10_000

const refuser = (status: number, refus: Refus) => Response.json(refus, { status })

export async function traiterReservation(payload: Payload, requete: Request): Promise<Response> {
  const brut = await lireCorps(requete)
  const lue = lireSaisie(brut)
  if (!lue.ok) return refuser(422, { erreurs: lue.erreurs })

  // « site » est un champ piège, invisible : seul un robot le remplit.
  const { site, jeton } = brut as { site?: unknown; jeton?: unknown }
  if (site || !(await verifierTurnstile(jeton, requete.url))) {
    return refuser(403, { raison: 'robot' })
  }

  const resultat = await reserver(payload, lue.saisie, new Date())
  if (!resultat.ok) return refuser(409, { raison: resultat.raison })

  await Promise.all([
    prevenir(payload, resultat.reservation),
    compter(payload, 'trial_form_submit', '').catch((erreur) =>
      console.error(
        JSON.stringify({ level: 'error', msg: `Essai non compté : ${String(erreur)}` }),
      ),
    ),
  ])
  return Response.json({ creneau: lue.saisie.creneau }, { status: 201 })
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
