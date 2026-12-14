import type { Emplacement, Evenement } from '../mesures/evenements'

/** Part même si la page se ferme juste après. Un échec ne gêne personne. */
export const mesurer = (evenement: Evenement, emplacement?: Emplacement) =>
  navigator.sendBeacon?.('/actions/mesurer', JSON.stringify({ evenement, emplacement }))
