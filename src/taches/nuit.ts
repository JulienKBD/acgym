import type { Payload } from 'payload'
import { cacheDuSite } from '../cache'
import { jourDeSemaine, jourReunion } from '../lib/temps'
import { effacerLesAnciennesDemandes, effacerLesAnciensMessages } from './purge'
import { sauvegarder } from './sauvegarde'

type Liaisons = { D1: D1Database; SAUVEGARDES: R2Bucket }

/** Lancé à minuit, heure de La Réunion. Rend le nom des tâches en échec : aucune n'arrête les autres. */
export async function travaillerLaNuit(
  payload: Payload,
  { D1, SAUVEGARDES }: Liaisons,
  maintenant: Date,
): Promise<string[]> {
  const jour = jourReunion(maintenant)
  const taches: [string, () => Promise<unknown>][] = [
    // Une promo commence, une fermeture se termine : les pages changent avec la date.
    ['Rafraîchissement', cacheDuSite.perimerPages],
    ['Anciennes réservations', () => effacerLesAnciennesDemandes(payload, maintenant)],
    ['Anciens messages', () => effacerLesAnciensMessages(payload, maintenant)],
  ]
  if (jourDeSemaine(jour) === 'lundi') {
    taches.push(['Sauvegarde', () => sauvegarder(D1, SAUVEGARDES, jour)])
  }

  const echecs: string[] = []
  for (const [nom, faire] of taches) {
    try {
      await faire()
    } catch (erreur) {
      echecs.push(nom)
      console.error(JSON.stringify({ level: 'error', msg: `${nom} : ${String(erreur)}` }))
    }
  }
  return echecs
}
