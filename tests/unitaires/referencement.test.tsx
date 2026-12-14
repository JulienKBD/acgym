import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { DonneesStructurees, leClub, lesQuestions, unArticle } from '@/site/referencement'

const SITE = 'https://acgym.re'
const club = {
  rue: '8 rue Georgette Vassor',
  codePostal: '97427',
  ville: 'L’Étang-Salé',
  telephone: '0262 10 03 89',
  email: 'contact@acgym.re',
  facebook: 'https://www.facebook.com/AnabolicConceptGym',
  latitude: -21.27,
  longitude: 55.37,
  noteGoogle: 4.8,
  nombreAvis: 120,
  horaires: [{ jours: ['lundi', 'dimanche'], ouverture: '04:00', fermeture: '00:00' }],
} as never

test('le club : adresse, téléphone, position, horaires', () => {
  const donnees = leClub({
    club,
    fermetures: [],
    description: 'Salle',
    image: '/a.webp',
    site: SITE,
  })
  expect(donnees).toMatchObject({
    '@type': 'ExerciseGym',
    name: 'AC GYM',
    url: SITE,
    telephone: '+262262100389',
    image: 'https://acgym.re/a.webp',
    address: { streetAddress: '8 rue Georgette Vassor', postalCode: '97427', addressCountry: 'RE' },
    geo: { latitude: -21.27, longitude: 55.37 },
    sameAs: ['https://www.facebook.com/AnabolicConceptGym'],
    openingHoursSpecification: [
      { dayOfWeek: ['Monday', 'Sunday'], opens: '04:00', closes: '00:00' },
    ],
  })
})

test('aucune note : Google refuse celles qu’une entreprise publie sur elle-même', () => {
  const donnees = leClub({ club, fermetures: [], site: SITE })
  expect(JSON.stringify(donnees)).not.toMatch(/rating|4\.8/i)
})

test('une fermeture exceptionnelle est annoncée à Google', () => {
  const fermetures = [{ motif: 'Noël', debut: '2026-12-25T12:00:00.000Z' }] as never
  expect(leClub({ club, fermetures, site: SITE })).toMatchObject({
    specialOpeningHoursSpecification: [
      { opens: '00:00', closes: '00:00', validFrom: '2026-12-25', validThrough: '2026-12-25' },
    ],
  })
})

test('un club à peine rempli ne donne que ce qu’on sait', () => {
  const donnees = JSON.parse(JSON.stringify(leClub({ club: {}, fermetures: [], site: SITE })))
  expect(Object.keys(donnees).sort()).toEqual([
    '@context',
    '@id',
    '@type',
    'alternateName',
    'name',
    'url',
  ])
})

test('questions et article', () => {
  expect(lesQuestions([{ question: 'Parking ?', reponse: 'Oui.' }] as never)).toMatchObject({
    '@type': 'FAQPage',
    mainEntity: [{ '@type': 'Question', name: 'Parking ?', acceptedAnswer: { text: 'Oui.' } }],
  })
  expect(
    unArticle(
      {
        titre: 'Dormir',
        extrait: 'Huit heures',
        slug: 'dormir',
        date: '2026-11-02T12:00:00.000Z',
        updatedAt: '2026-11-03T08:00:00.000Z',
        auteur: 'Léa',
      } as never,
      SITE,
    ),
  ).toMatchObject({
    '@type': 'Article',
    headline: 'Dormir',
    datePublished: '2026-11-02',
    mainEntityOfPage: 'https://acgym.re/conseils/dormir',
  })
})

test('un texte saisi dans l’admin ne peut pas sortir de la balise', () => {
  const html = renderToStaticMarkup(
    <DonneesStructurees donnees={{ name: '</script><script>alert(1)</script>' }} />,
  )
  expect(html.match(/<\/script>/g)).toHaveLength(1)
  expect(JSON.parse(html.replace(/^<script[^>]*>|<\/script>$/g, '')).name).toContain('</script>')
})
