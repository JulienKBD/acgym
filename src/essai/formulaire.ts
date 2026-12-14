import type { Payload } from 'payload'
import { recevoir, refuser } from '../formulaires/recevoir'
import { compter } from '../mesures/mesures'
import { prevenir } from './courriels'
import { reserver } from './reserver'
import { lireSaisie } from './saisie'

export async function traiterReservation(payload: Payload, requete: Request): Promise<Response> {
  const recue = await recevoir(requete, lireSaisie)
  if ('refus' in recue) return recue.refus

  const resultat = await reserver(payload, recue.saisie, new Date())
  if (!resultat.ok) return refuser(409, { raison: resultat.raison })

  await Promise.all([
    prevenir(payload, resultat.reservation),
    compter(payload, 'trial_form_submit', '').catch((erreur) =>
      console.error(
        JSON.stringify({ level: 'error', msg: `Essai non compté : ${String(erreur)}` }),
      ),
    ),
  ])
  return Response.json({ creneau: recue.saisie.creneau }, { status: 201 })
}
