import { instantReunion } from '../lib/temps'

/** « 2026-12-15T09:30 » → « 2026-12-15-0930.ics ». */
export const nomDeFichier = (creneau: string) => `${creneau.replace('T', '-').replace(':', '')}.ics`

export function lireNomDeFichier(nom: string): Date | null {
  const [, jour, heures, mins] = /^(\d{4}-\d\d-\d\d)-(\d\d)(\d\d)\.ics$/.exec(nom) ?? []
  if (!jour) return null
  const instant = instantReunion(jour, `${heures}:${mins}`)
  return Number.isNaN(instant.getTime()) ? null : instant
}

type Seance = { debut: Date; duree: number; adresse?: string; aApporter: string[]; cree: Date }

/** Le format iCalendar (RFC 5545), lu par Google Agenda, Apple et Outlook. */
export function evenement({ debut, duree, adresse, aApporter, cree }: Seance): string {
  const fin = new Date(debut.getTime() + duree * 60_000)
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AC GYM//Essai//FR',
    'BEGIN:VEVENT',
    `UID:essai-${enUtc(debut)}@acgym.re`,
    `DTSTAMP:${enUtc(cree)}`,
    `DTSTART:${enUtc(debut)}`,
    `DTEND:${enUtc(fin)}`,
    'SUMMARY:Séance d’essai à AC GYM',
    ...(adresse ? [`LOCATION:${echapper(adresse)}`] : []),
    ...(aApporter.length
      ? [`DESCRIPTION:${echapper(`À apporter : ${aApporter.join(', ')}`)}`]
      : []),
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
    .map(plier)
    .join('\r\n')
}

/** 2026-12-15T05:30:00.000Z → 20261215T053000Z */
const enUtc = (date: Date) => date.toISOString().replace(/[-:]|\.\d+/g, '')

const echapper = (texte: string) => texte.replace(/[\\,;]/g, '\\$&').replace(/\r?\n/g, '\\n')

/** Une ligne ne dépasse pas 75 octets : la suite va à la ligne, précédée d'un espace. */
function plier(ligne: string): string {
  const morceaux = ['']
  let taille = 0
  for (const signe of ligne) {
    const octets = new TextEncoder().encode(signe).length
    if (taille + octets > 73) {
      morceaux.push('')
      taille = 0
    }
    morceaux[morceaux.length - 1] += signe
    taille += octets
  }
  return morceaux.join('\r\n ')
}
