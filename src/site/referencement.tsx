import { JOURS, type Jour } from '../lib/temps'
import { lireTelephone } from '../lib/telephone'
import { adresseImage } from '../images/adresses'
import type { Article, Fermeture, InfosClub, Photo, Question } from '../payload-types'
import { estAffichable } from './composants/Photo'

/** Ce que Google lit pour comprendre le site (schema.org). */

const JOURS_EN_ANGLAIS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]
const enAnglais = (jour: Jour) => JOURS_EN_ANGLAIS[JOURS.indexOf(jour)]!

/** « undefined » disparaît du JSON : rien n'est annoncé que le club n'ait rempli. */
const siRempli = <Element,>(liste: Element[]) => (liste.length > 0 ? liste : undefined)

type Club = {
  club: Partial<InfosClub>
  fermetures: Fermeture[]
  description?: string
  image?: string
  site: string
}

/** Sans la note Google : une entreprise n'a pas le droit d'y publier sa propre note. */
export const leClub = ({ club, fermetures, description, image, site }: Club) => ({
  '@context': 'https://schema.org',
  '@type': 'ExerciseGym',
  '@id': `${site}/#club`,
  name: 'AC GYM',
  alternateName: 'Anabolic Concept Gym',
  url: site,
  description,
  image: image && site + image,
  telephone: lireTelephone(club.telephone ?? '') ?? undefined,
  email: club.email ?? undefined,
  address: club.rue
    ? {
        '@type': 'PostalAddress',
        streetAddress: club.rue,
        postalCode: club.codePostal,
        addressLocality: club.ville,
        addressRegion: 'La Réunion',
        addressCountry: 'RE',
      }
    : undefined,
  geo:
    club.latitude && club.longitude
      ? { '@type': 'GeoCoordinates', latitude: club.latitude, longitude: club.longitude }
      : undefined,
  openingHoursSpecification: siRempli(
    (club.horaires ?? []).map(({ jours, ouverture, fermeture }) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: jours.map(enAnglais),
      opens: ouverture,
      closes: fermeture,
    })),
  ),
  // Ouvrir et fermer à la même heure : fermé toute la journée.
  specialOpeningHoursSpecification: siRempli(
    fermetures.map(({ debut, fin }) => ({
      '@type': 'OpeningHoursSpecification',
      opens: '00:00',
      closes: '00:00',
      validFrom: debut.slice(0, 10),
      validThrough: (fin ?? debut).slice(0, 10),
    })),
  ),
  sameAs: siRempli([club.facebook, club.instagram].filter(Boolean)),
})

export const lesQuestions = (questions: Question[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: questions.map(({ question, reponse }) => ({
    '@type': 'Question',
    name: question,
    acceptedAnswer: { '@type': 'Answer', text: reponse },
  })),
})

export function unArticle(article: Article, site: string) {
  const { titre, extrait, slug, date, updatedAt, auteur, couverture } = article
  const image = photoDePartage(couverture)
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: titre,
    description: extrait,
    image: image && site + image.url,
    datePublished: date.slice(0, 10),
    dateModified: updatedAt,
    author: { '@type': 'Organization', name: auteur || 'AC GYM' },
    publisher: { '@id': `${site}/#club`, '@type': 'ExerciseGym', name: 'AC GYM', url: site },
    mainEntityOfPage: `${site}/conseils/${slug}`,
  }
}

/** Photo montrée par Facebook ou WhatsApp quand quelqu'un partage la page : la première affichable. */
export function photoDePartage(...photos: (Photo | number | null | undefined)[]) {
  const photo = photos.find(estAffichable)
  return photo && { url: adresseImage(photo, 1440, 'webp'), alt: photo.alt }
}

/** « < » est écrit autrement : un texte de l'admin ne peut pas fermer la balise. */
export const DonneesStructurees = ({ donnees }: { donnees: object }) => (
  <script
    type="application/ld+json"
    dangerouslySetInnerHTML={{ __html: JSON.stringify(donnees).replaceAll('<', '\\u003c') }}
  />
)
