import { describe, expect, test } from 'vitest'
import {
  direEtat,
  heuresAllumees,
  preparerOuverture,
  resumerHoraires,
  type Horaire,
} from '@/lib/ouverture'
import { instantReunion, JOURS } from '@/lib/temps'

const TOUS_LES_JOURS: Horaire[] = [{ jours: [...JOURS], ouverture: '04:00', fermeture: '00:00' }]
const SEMAINE_ET_SAMEDI: Horaire[] = [
  {
    jours: ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi'],
    ouverture: '05:00',
    fermeture: '22:00',
  },
  { jours: ['samedi'], ouverture: '08:00', fermeture: '18:00' },
]
const SOIREE: Horaire[] = [{ jours: ['vendredi'], ouverture: '18:00', fermeture: '02:00' }]

const fermeture = (motif: string, debut: string, fin?: string) => ({
  motif,
  debut: `${debut}T12:00:00.000Z`,
  fin: fin ? `${fin}T12:00:00.000Z` : null,
})

describe('ce que dit le site, heure de La Réunion', () => {
  const dire = (
    horaires: Horaire[],
    [jour, heure]: [string, string],
    fermetures: ReturnType<typeof fermeture>[] = [],
  ) => direEtat(preparerOuverture(horaires, fermetures), instantReunion(jour, heure))

  // Le 14 décembre 2026 est un lundi.
  test.each([
    ['03:59', 'Fermé. On ouvre à 4h.'],
    ['04:00', 'Ouvert en ce moment, jusqu’à minuit.'],
    ['23:59', 'Ouvert en ce moment, jusqu’à minuit.'],
    ['00:00', 'Fermé. On ouvre à 4h.'],
  ])('4h – minuit, 7j/7, à %s', (heure, phrase) => {
    expect(dire(TOUS_LES_JOURS, ['2026-12-14', heure])).toBe(phrase)
  })

  test('après la fermeture : demain, puis le prochain jour ouvert', () => {
    expect(dire(SEMAINE_ET_SAMEDI, ['2026-12-14', '22:00'])).toBe('Fermé. On ouvre demain à 5h.')
    expect(dire(SEMAINE_ET_SAMEDI, ['2026-12-19', '18:00'])).toBe('Fermé. On ouvre lundi à 5h.')
  })

  test('deux ouvertures dans la journée', () => {
    const coupure: Horaire[] = [
      { jours: ['lundi'], ouverture: '09:00', fermeture: '12:00' },
      { jours: ['lundi'], ouverture: '14:00', fermeture: '19:00' },
    ]
    expect(dire(coupure, ['2026-12-14', '13:00'])).toBe('Fermé. On ouvre à 14h.')
    expect(dire(coupure, ['2026-12-14', '14:00'])).toBe('Ouvert en ce moment, jusqu’à 19h.')
  })

  test('une soirée qui passe minuit', () => {
    expect(dire(SOIREE, ['2026-12-19', '01:30'])).toBe('Ouvert en ce moment, jusqu’à 2h.')
    expect(dire(SOIREE, ['2026-12-19', '02:00'])).toBe('Fermé. On ouvre vendredi à 18h.')
    // Fermé le samedi, mais la soirée a commencé vendredi.
    const samedi = [fermeture('Travaux', '2026-12-19')]
    expect(dire(SOIREE, ['2026-12-19', '01:30'], samedi)).toBe('Ouvert en ce moment, jusqu’à 2h.')
  })

  test('une fermeture exceptionnelle passe avant les horaires', () => {
    const nouvelAn = [fermeture('Jour de l’An', '2027-01-01')]
    expect(dire(TOUS_LES_JOURS, ['2026-12-31', '23:59'], nouvelAn)).toContain('Ouvert')
    expect(dire(TOUS_LES_JOURS, ['2027-01-01', '10:00'], nouvelAn)).toBe(
      'Fermé aujourd’hui\u00a0: Jour de l’An. On ouvre demain à 4h.',
    )
    // La veille au soir, le site ne promet pas 4h le lendemain.
    expect(dire(SEMAINE_ET_SAMEDI, ['2026-12-31', '22:30'], nouvelAn)).toBe(
      'Fermé. On ouvre samedi à 8h.',
    )
  })

  test('une longue fermeture donne la date de retour', () => {
    const travaux = [fermeture('Travaux', '2026-12-20', '2027-01-10')]
    expect(dire(TOUS_LES_JOURS, ['2026-12-21', '09:00'], travaux)).toBe(
      'Fermé aujourd’hui\u00a0: Travaux. On ouvre le 11 janvier à 4h.',
    )
    const sansFin = [fermeture('Travaux', '2026-12-20', '2028-01-10')]
    expect(dire(TOUS_LES_JOURS, ['2026-12-21', '09:00'], sansFin)).toBe(
      'Fermé aujourd’hui\u00a0: Travaux.',
    )
  })

  test('horaires jamais remplis : rien à dire', () => {
    expect(dire([], ['2026-12-14', '10:00'])).toBe('')
  })
})

describe('les 24 tubes', () => {
  const allumees = (horaires: Horaire[], jour: string, fermetures = [] as never[]) =>
    heuresAllumees(preparerOuverture(horaires, fermetures), instantReunion(jour, '10:00'))
      .map((allumee, heure) => (allumee ? heure : null))
      .filter((heure) => heure !== null)

  test('allumés de 4h à minuit', () => {
    expect(allumees(TOUS_LES_JOURS, '2026-12-14')).toEqual(
      Array.from({ length: 20 }, (_, n) => n + 4),
    )
  })

  test('une heure entamée est allumée, la fin de la veille aussi', () => {
    const tot: Horaire[] = [{ jours: ['lundi'], ouverture: '05:30', fermeture: '07:15' }]
    expect(allumees(tot, '2026-12-14')).toEqual([5, 6, 7])
    expect(allumees(SOIREE, '2026-12-19')).toEqual([0, 1])
  })

  test('tous éteints un jour de fermeture', () => {
    const jour = [fermeture('Jour de l’An', '2027-01-01')]
    expect(allumees(TOUS_LES_JOURS, '2027-01-01', jour as never[])).toEqual([])
  })
})

describe('les horaires en toutes lettres', () => {
  test.each<[string, Horaire[], [string, string][]]>([
    ['tous les jours', TOUS_LES_JOURS, [['Tous les jours', 'de 4h à minuit']]],
    [
      'semaine et samedi',
      SEMAINE_ET_SAMEDI,
      [
        ['Du lundi au vendredi', 'de 5h à 22h'],
        ['Samedi', 'de 8h à 18h'],
      ],
    ],
    [
      'jours séparés',
      [{ jours: ['vendredi', 'lundi', 'mercredi'], ouverture: '09:00', fermeture: '12:30' }],
      [['Lundi, mercredi et vendredi', 'de 9h à 12h30']],
    ],
    [
      'coupure de midi',
      [
        { jours: ['samedi', 'dimanche'], ouverture: '14:00', fermeture: '19:00' },
        { jours: ['samedi', 'dimanche'], ouverture: '09:00', fermeture: '12:00' },
      ],
      [['Samedi et dimanche', 'de 9h à 12h et de 14h à 19h']],
    ],
    ['rien', [], []],
  ])('%s', (_, horaires, attendu) => {
    expect(resumerHoraires(horaires).map(({ jours, heures }) => [jours, heures])).toEqual(attendu)
  })
})
