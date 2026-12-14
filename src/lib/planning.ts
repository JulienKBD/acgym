import type { Cours } from '../payload-types'
import { afficherDate, ajouterJours, jourDeSemaine, JOURS, type Jour } from './temps'

type Fermeture = { motif: string; debut: string; fin?: string | null }

export type JourDeCours = {
  jour: Jour
  aujourdhui: boolean
  /** « Fermé le 25 décembre : Noël », si la prochaine fois que ce jour revient le club est fermé. */
  fermeture: string | undefined
  cours: Cours[]
}

/** La semaine type, du lundi au dimanche, avec les fermetures des sept prochains jours. */
export function semaineDeCours(
  cours: Cours[],
  fermetures: Fermeture[],
  aujourdhui: string,
): JourDeCours[] {
  const prochains = Array.from({ length: 7 }, (_, rang) => ajouterJours(aujourdhui, rang))

  return JOURS.map((jour) => {
    const date = prochains.find((un) => jourDeSemaine(un) === jour)!
    const fermeture = fermetures.find(
      ({ debut, fin }) => debut.slice(0, 10) <= date && date <= (fin ?? debut).slice(0, 10),
    )
    return {
      jour,
      aujourdhui: date === aujourdhui,
      fermeture: fermeture && `Fermé le ${afficherDate(date)} : ${fermeture.motif}`,
      cours: cours.filter((un) => un.jour === jour),
    }
  })
}
