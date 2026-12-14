import {
  instantReunion,
  jourDeSemaine,
  jourReunion,
  minutes,
  minutesEnHeure,
  type Jour,
} from './temps'

export type ReglageDesCreneaux = {
  plages?: { jours: Jour[]; premier: string; dernier: string }[] | null
  /** En minutes. */
  intervalle: number
  duree: number
  places: number
  /** En heures. */
  delaiMinimum: number
  joursMax: number
}

/** Un jour et ses heures libres : { jour: '2026-12-14', heures: ['09:00', '09:30'] }. */
export type JourLibre = { jour: string; heures: string[] }

type Demande = {
  reglage: ReglageDesCreneaux
  fermetures: { debut: string; fin?: string | null }[]
  /** Les débuts de séance déjà réservés. */
  reservations: string[]
  maintenant: Date
}

const MINUTE = 60_000
const JOURNEE = 24 * 60 * MINUTE

export function creneauxLibres({
  reglage,
  fermetures,
  reservations,
  maintenant,
}: Demande): JourLibre[] {
  const { plages, intervalle, duree, places, delaiMinimum, joursMax } = reglage
  const auPlusTot = maintenant.getTime() + delaiMinimum * 60 * MINUTE

  return Array.from({ length: joursMax + 1 }, (_, decalage) =>
    jourReunion(new Date(maintenant.getTime() + decalage * JOURNEE)),
  )
    .filter(
      (jour) =>
        !fermetures.some(
          ({ debut, fin }) => debut.slice(0, 10) <= jour && jour <= (fin ?? debut).slice(0, 10),
        ),
    )
    .map((jour) => ({
      jour,
      heures: heuresProposees(plages ?? [], jourDeSemaine(jour), intervalle).filter((heure) => {
        const instant = instantReunion(jour, heure)
        return (
          instant > maintenant &&
          instant.getTime() >= auPlusTot &&
          !estPlein(instant.toISOString(), reservations, duree, places)
        )
      }),
    }))
    .filter(({ heures }) => heures.length > 0)
}

function heuresProposees(
  plages: NonNullable<ReglageDesCreneaux['plages']>,
  jour: Jour,
  intervalle: number,
): string[] {
  const departs = new Set<number>()
  for (const { jours, premier, dernier } of plages) {
    if (!jours.includes(jour)) continue
    for (let depart = minutes(premier); depart <= minutes(dernier); depart += intervalle) {
      departs.add(depart)
    }
  }
  return [...departs].sort((a, b) => a - b).map(minutesEnHeure)
}

/** Toutes les places sont-elles prises, à un moment ou un autre de cette séance ? */
export function estPlein(
  debut: string,
  reservations: string[],
  duree: number,
  places: number,
): boolean {
  const depart = Date.parse(debut)
  const longueur = duree * MINUTE
  const voisines = reservations
    .map((reservation) => Date.parse(reservation))
    .filter((autre) => Math.abs(autre - depart) < longueur)
  // La salle est la plus remplie au moment où quelqu'un arrive.
  return [depart, ...voisines.filter((autre) => autre > depart)].some(
    (arrivee) =>
      voisines.filter((autre) => autre <= arrivee && arrivee < autre + longueur).length >= places,
  )
}
