/** Ce que le club mesure, sans cookie ni donnée personnelle (cahier des charges, section 5). */
export const EVENEMENTS = [
  'cta_click',
  'trial_form_start',
  'trial_form_submit',
  'tel_click',
  'directions_click',
] as const
export type Evenement = (typeof EVENEMENTS)[number]

/** Où se trouve le bouton d'essai sur la page. */
export const EMPLACEMENTS = [
  'en-tete',
  'haut-de-page',
  'objectifs',
  'zones',
  'etapes',
  'avis',
  'formules',
  'equipe',
  'questions',
  'article',
  'page-introuvable',
  'bas-de-page',
  'barre-mobile',
] as const
export type Emplacement = (typeof EMPLACEMENTS)[number]
