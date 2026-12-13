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

/** « 18:30 » → « 18h30 », « 04:00 » → « 4h », « 00:00 » → « minuit ». */
export function afficherHeure(heure: string): string {
  if (heure === '00:00') return 'minuit'
  const [heures, mins] = heure.split(':')
  return `${Number(heures)}h${mins === '00' ? '' : mins}`
}

/** Le jour qu'il est à La Réunion : « 2026-12-13 ». */
export const jourReunion = (instant: Date) =>
  new Date(instant.getTime() + DECALAGE).toISOString().slice(0, 10)

/** Payload range une date sans heure à midi UTC : « 2026-12-13 » → « 2026-12-13T12:00:00.000Z ». */
export const dateDuJour = (jour: string) => `${jour}T12:00:00.000Z`

export const jourDeSemaine = (jour: string): Jour =>
  JOURS[(new Date(`${jour}T00:00:00Z`).getUTCDay() + 6) % 7]!

/** L'instant où il est cette heure-là au club. */
export const instantReunion = (jour: string, heure: string) => new Date(`${jour}T${heure}:00+04:00`)
