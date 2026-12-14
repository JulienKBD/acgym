/** Proposés dans le formulaire et dans la fiche de réservation. */
export const OBJECTIFS = [
  { value: 'perte-de-poids', label: 'Perdre du poids' },
  { value: 'tonification', label: 'Me tonifier' },
  { value: 'prise-de-muscle', label: 'Prendre du muscle' },
  { value: 'competition', label: 'Préparer une compétition' },
  { value: 'forme', label: 'Garder la forme' },
] as const

export type Objectif = (typeof OBJECTIFS)[number]['value']
