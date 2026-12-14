import { describe, expect, test } from 'vitest'
import { creneauxLibres, estPlein, type ReglageDesCreneaux } from '@/lib/creneaux'
import { instantReunion } from '@/lib/temps'

// Lundi 14 décembre 2026, 8 h à La Réunion.
const maintenant = instantReunion('2026-12-14', '08:00')
const reglage: ReglageDesCreneaux = {
  plages: [{ jours: ['lundi', 'mardi'], premier: '09:00', dernier: '11:00' }],
  intervalle: 60,
  duree: 90,
  places: 1,
  delaiMinimum: 0,
  joursMax: 7,
}
const libres = (
  change: Partial<ReglageDesCreneaux> = {},
  reste: Partial<Parameters<typeof creneauxLibres>[0]> = {},
) =>
  creneauxLibres({
    reglage: { ...reglage, ...change },
    fermetures: [],
    reservations: [],
    maintenant,
    ...reste,
  })
const heuresDu = (jour: string, jours: ReturnType<typeof libres>) =>
  jours.find((un) => un.jour === jour)?.heures ?? []

describe('créneaux proposés', () => {
  test('toutes les heures de la plage, dernière séance comprise, jusqu’au dernier jour permis', () => {
    expect(libres()).toEqual([
      { jour: '2026-12-14', heures: ['09:00', '10:00', '11:00'] },
      { jour: '2026-12-15', heures: ['09:00', '10:00', '11:00'] },
      { jour: '2026-12-21', heures: ['09:00', '10:00', '11:00'] },
    ])
  })

  test('le délai minimum compte en heures, même à cheval sur le lendemain', () => {
    expect(heuresDu('2026-12-14', libres({ delaiMinimum: 2 }))).toEqual(['10:00', '11:00'])
    const passe24h = libres({ delaiMinimum: 26 })
    expect(passe24h[0]).toEqual({ jour: '2026-12-15', heures: ['10:00', '11:00'] })
  })

  test('un créneau déjà commencé n’est plus proposé', () => {
    const a10h = libres({}, { maintenant: instantReunion('2026-12-14', '10:00') })
    expect(heuresDu('2026-12-14', a10h)).toEqual(['11:00'])
  })

  test('une fermeture exceptionnelle retire ses jours, premier et dernier compris', () => {
    const fermetures = [{ debut: '2026-12-14T12:00:00.000Z', fin: '2026-12-15T12:00:00.000Z' }]
    expect(libres({}, { fermetures }).map(({ jour }) => jour)).toEqual(['2026-12-21'])
  })

  test('une réservation bloque toute la durée de sa séance, avant comme après', () => {
    const reservations = ['2026-12-14T06:00:00.000Z'] // 10 h : touche 9 h (fin 10 h 30) et 11 h.
    expect(heuresDu('2026-12-14', libres({}, { reservations }))).toEqual([])
    const courte = libres({ duree: 60 }, { reservations })
    expect(heuresDu('2026-12-14', courte)).toEqual(['09:00', '11:00'])
  })

  test('avec deux places, il en reste une', () => {
    const une = ['2026-12-14T06:00:00.000Z']
    expect(heuresDu('2026-12-14', libres({ places: 2 }, { reservations: une }))).toHaveLength(3)
    const deux = [...une, ...une]
    expect(heuresDu('2026-12-14', libres({ places: 2 }, { reservations: deux }))).toEqual([])
  })

  test('deux plages qui se touchent ne donnent pas deux fois la même heure', () => {
    const plages = [
      { jours: ['lundi' as const], premier: '10:00', dernier: '11:00' },
      { jours: ['lundi' as const], premier: '09:00', dernier: '10:00' },
    ]
    expect(heuresDu('2026-12-14', libres({ plages }))).toEqual(['09:00', '10:00', '11:00'])
  })

  test('rien de réglé : rien à proposer', () => {
    expect(libres({ plages: null })).toEqual([])
  })
})

test('deux séances qui se suivent n’occupent pas deux places en même temps', () => {
  const heure = (h: string) => instantReunion('2026-12-14', h).toISOString()
  // 9 h–10 h et 10 h–11 h : jamais ensemble. Une troisième, à 9 h 30, tient à deux places.
  expect(estPlein(heure('09:30'), [heure('09:00'), heure('10:00')], 60, 2)).toBe(false)
  expect(estPlein(heure('09:30'), [heure('09:00'), heure('09:15')], 60, 2)).toBe(true)
})
