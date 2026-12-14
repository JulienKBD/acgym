import { describe, expect, test } from 'vitest'
import { semaineDeCours } from '@/lib/planning'
import { JOURS } from '@/lib/temps'

const cours = (jour: string, nom: string) => ({ jour, nom }) as never

describe('semaine de cours', () => {
  // Lundi 14 décembre 2026.
  const semaine = (fermetures: Parameters<typeof semaineDeCours>[1] = [], jour = '2026-12-14') =>
    semaineDeCours([cours('lundi', 'Cycling'), cours('mercredi', 'Yoga')], fermetures, jour)

  test('les sept jours dans l’ordre, chacun avec ses cours', () => {
    expect(semaine().map(({ jour }) => jour)).toEqual(JOURS)
    expect(semaine().map(({ cours }) => cours.length)).toEqual([1, 0, 1, 0, 0, 0, 0])
  })

  test('aujourd’hui est repéré', () => {
    expect(semaine().filter(({ aujourdhui }) => aujourdhui)).toMatchObject([{ jour: 'lundi' }])
    expect(semaine([], '2026-12-20').filter(({ aujourdhui }) => aujourdhui)).toMatchObject([
      { jour: 'dimanche' },
    ])
  })

  test('une fermeture est annoncée sur le jour qu’elle touche, dans les sept prochains jours', () => {
    const noel = {
      motif: 'Travaux',
      debut: '2026-12-16T12:00:00.000Z',
      fin: '2026-12-17T12:00:00.000Z',
    }
    const jours = semaine([noel, { motif: 'Loin', debut: '2026-12-21T12:00:00.000Z' }])
    expect(jours.map(({ fermeture }) => fermeture)).toEqual([
      undefined,
      undefined,
      'Fermé le 16 décembre : Travaux',
      'Fermé le 17 décembre : Travaux',
      undefined,
      undefined,
      undefined,
    ])
  })

  test('un jour déjà passé parle de la semaine suivante', () => {
    const jours = semaine([{ motif: 'Noël', debut: '2026-12-21T12:00:00.000Z' }], '2026-12-16')
    expect(jours[0]!.fermeture).toBe('Fermé le 21 décembre : Noël')
  })
})
