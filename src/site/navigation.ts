import { lireTelephone } from '../lib/telephone'
import type { InfosClub } from '../payload-types'

/** Les pages du menu et du pied de page. */
export const PAGES = [
  { href: '/formules', nom: 'Formules' },
  { href: '/la-salle', nom: 'La salle' },
  { href: '/planning', nom: 'Planning' },
  { href: '/conseils', nom: 'Conseils' },
  { href: '/contact', nom: 'Contact' },
] as const
export type PageDuMenu = (typeof PAGES)[number]

type Club = Partial<InfosClub>

export function lienAppel({ telephone }: Club): string | undefined {
  const numero = lireTelephone(telephone ?? '')
  return numero ? `tel:${numero}` : undefined
}

export const adresseDuClub = ({ rue, codePostal, ville }: Club) =>
  rue && ville ? `${rue}, ${[codePostal, ville].filter(Boolean).join(' ')}` : undefined

/** Le lien collé par le club. Sinon, l'application de plan cherche l'adresse. */
export function lienItineraire(club: Club): string | undefined {
  const adresse = adresseDuClub(club)
  return (
    club.itineraire ||
    (adresse && `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(adresse)}`)
  )
}

export const lienWaze = ({ latitude, longitude }: Club) =>
  latitude && longitude ? `https://waze.com/ul?ll=${latitude},${longitude}&navigate=yes` : undefined
