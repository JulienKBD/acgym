import type { Payload } from 'payload'
import { creneauxLibres, estPlein, type JourLibre } from '../lib/creneaux'
import { dateDuJour, instantReunion, jourReunion } from '../lib/temps'
import type { DemandeEssai } from '../payload-types'
import type { Saisie } from './saisie'

export type Resultat =
  | { ok: true; reservation: DemandeEssai }
  /** `pris` : ce créneau n'est plus libre. `deja` : ce numéro a déjà une séance à venir. */
  | { ok: false; raison: 'pris' | 'deja' }

/** Les jours et heures encore libres. Rien n'y dit qui a réservé. */
export async function creneauxDuClub(payload: Payload, maintenant: Date): Promise<JourLibre[]> {
  return (await lirePlanning(payload, maintenant)).libres
}

export async function reserver(
  payload: Payload,
  saisie: Saisie,
  maintenant: Date,
): Promise<Resultat> {
  const { libres, reglage, reservations } = await lirePlanning(payload, maintenant)
  const [jour = '', heure = ''] = saisie.creneau.split('T')
  if (dejaPrevue(saisie, reservations, maintenant)) return { ok: false, raison: 'deja' }
  if (!libres.some((libre) => libre.jour === jour && libre.heures.includes(heure))) {
    return { ok: false, raison: 'pris' }
  }

  const reservation = await payload.create({
    collection: 'demandes-essai',
    data: {
      ...saisie,
      creneau: instantReunion(jour, heure).toISOString(),
      consentement: maintenant.toISOString(),
      statut: 'reserve',
    },
  })

  // D1 n'a pas de transaction : quelqu'un a pu réserver entre la lecture et l'écriture. On relit, et
  // les premiers arrivés (le plus petit numéro) gardent leur place.
  const avant = (await lireReservations(payload, maintenant, reglage.duree)).filter(
    ({ id }) => id < reservation.id,
  )
  const creneaux = avant.map(({ creneau }) => creneau)
  const raison = dejaPrevue(saisie, avant, maintenant)
    ? 'deja'
    : estPlein(reservation.creneau, creneaux, reglage.duree, reglage.places)
      ? 'pris'
      : undefined
  if (!raison) return { ok: true, reservation }

  await payload.delete({ collection: 'demandes-essai', id: reservation.id })
  return { ok: false, raison }
}

const dejaPrevue = ({ telephone }: Saisie, reservations: DemandeEssai[], maintenant: Date) =>
  reservations.some(
    (une) =>
      une.telephone === telephone && une.statut === 'reserve' && new Date(une.creneau) > maintenant,
  )

async function lirePlanning(payload: Payload, maintenant: Date) {
  const reglage = await payload.findGlobal({ slug: 'creneaux-essai' })
  const aujourdhui = dateDuJour(jourReunion(maintenant))
  const [reservations, { docs: fermetures }] = await Promise.all([
    lireReservations(payload, maintenant, reglage.duree),
    payload.find({
      collection: 'fermetures',
      pagination: false,
      where: {
        or: [
          { debut: { greater_than_equal: aujourdhui } },
          { fin: { greater_than_equal: aujourdhui } },
        ],
      },
    }),
  ])
  const libres = creneauxLibres({
    reglage,
    fermetures,
    reservations: reservations.map(({ creneau }) => creneau),
    maintenant,
  })
  return { reglage, reservations, libres }
}

/** Celles qui occupent une place : à venir, ou en cours. */
async function lireReservations(payload: Payload, maintenant: Date, duree: number) {
  const { docs } = await payload.find({
    collection: 'demandes-essai',
    pagination: false,
    where: {
      statut: { not_equals: 'annule' },
      creneau: { greater_than: new Date(maintenant.getTime() - duree * 60_000).toISOString() },
    },
  })
  return docs
}
