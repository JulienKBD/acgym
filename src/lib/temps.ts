export const JOURS = [
  'lundi',
  'mardi',
  'mercredi',
  'jeudi',
  'vendredi',
  'samedi',
  'dimanche',
] as const

export type Jour = (typeof JOURS)[number]

/** La Réunion est à UTC+4 toute l'année, sans heure d'été. */
const DECALAGE = 4 * 60 * 60 * 1000

const deuxChiffres = (nombre: number) => String(nombre).padStart(2, '0')

/** « 18h30 », « 9h », « 1830 » ou « 24h » → « 18:30 », « 09:00 », « 18:30 », « 00:00 ». Sinon `null`. */
export function lireHeure(saisie: string): string | null {
  const simple = saisie.toLowerCase().replace(/\s/g, '')
  const lecture = /^(\d{1,2})(?:[h:](\d{2})?)?$/.exec(simple) ?? /^(\d{1,2})(\d{2})$/.exec(simple)
  if (!lecture) return null

  const heures = Number(lecture[1])
  const mins = Number(lecture[2] ?? 0)
  if (heures === 24 && mins === 0) return '00:00'
  return heures < 24 && mins < 60 ? `${deuxChiffres(heures)}:${deuxChiffres(mins)}` : null
}

/** « 18:30 » → 1110. */
export function minutes(heure: string): number {
  const [heures = 0, mins = 0] = heure.split(':').map(Number)
  return heures * 60 + mins
}

/** 1110 → « 18:30 ». */
export const minutesEnHeure = (mins: number) =>
  `${deuxChiffres(Math.floor(mins / 60) % 24)}:${deuxChiffres(mins % 60)}`

/** « 18:30 » → « 18h30 », « 04:00 » → « 4h », « 00:00 » → « minuit ». */
export function afficherHeure(heure: string): string {
  if (heure === '00:00') return 'minuit'
  const [heures, mins] = heure.split(':')
  return `${Number(heures)}h${mins === '00' ? '' : mins}`
}

/** Le jour qu'il est à La Réunion : « 2026-12-13 ». */
export const jourReunion = (instant: Date) =>
  new Date(instant.getTime() + DECALAGE).toISOString().slice(0, 10)

/** L'heure qu'il est à La Réunion, en minutes depuis minuit : 18 h 30 → 1110. */
export const minutesReunion = (instant: Date) =>
  Math.floor(((instant.getTime() + DECALAGE) % 86_400_000) / 60_000)

/** L'heure qu'il est à La Réunion, comme on la dit : « 22h14 », « 0h05 », « 4h ». */
export function afficherMoment(instant: Date): string {
  const mins = minutesReunion(instant)
  return `${Math.floor(mins / 60)}h${mins % 60 ? deuxChiffres(mins % 60) : ''}`
}

const MOIS = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
]

/** « 2027-01-01 » → « 1er janvier ». `Intl` écrit « 1 janvier ». */
export function afficherDate(jour: string): string {
  const [, mois, quantieme] = jour.split('-').map(Number)
  return `${quantieme === 1 ? '1er' : quantieme} ${MOIS[mois! - 1]}`
}

/** « 2026-12-25 » → « 25 décembre 2026 ». */
export const afficherDateComplete = (jour: string) => `${afficherDate(jour)} ${jour.slice(0, 4)}`

/** Payload range une date sans heure à midi UTC : « 2026-12-13 » → « 2026-12-13T12:00:00.000Z ». */
export const dateDuJour = (jour: string) => `${jour}T12:00:00.000Z`

export const jourDeSemaine = (jour: string): Jour =>
  JOURS[(new Date(`${jour}T00:00:00Z`).getUTCDay() + 6) % 7]!

/** L'instant où il est cette heure-là au club. */
export const instantReunion = (jour: string, heure: string) => new Date(`${jour}T${heure}:00+04:00`)

/** « 2026-12-15 » → « mardi 15 décembre ». */
export const direLeJour = (jour: string) => `${jourDeSemaine(jour)} ${afficherDate(jour)}`

/** « 2026-12-31 », 1 → « 2027-01-01 ». */
export const ajouterJours = (jour: string, nombre: number) =>
  new Date(Date.parse(jour) + nombre * 86_400_000).toISOString().slice(0, 10)
