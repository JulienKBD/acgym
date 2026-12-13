import { describe, expect, test } from 'vitest'
import { promoDuJour } from '@/lib/promo'

const promo = { actif: true, texte: 'Inscription offerte en janvier' }
const jour = (date: string) => `${date}T12:00:00.000Z`

describe('bandeau promo', () => {
  test.each<[string, Parameters<typeof promoDuJour>[0], string, boolean]>([
    ['sans dates : tout de suite', promo, '2026-12-14', true],
    ['décoché', { ...promo, actif: false }, '2026-12-14', false],
    ['sans texte', { actif: true, texte: null }, '2026-12-14', false],
    ['jamais rempli', {}, '2026-12-14', false],
    ['la veille du premier jour', { ...promo, debut: jour('2027-01-01') }, '2026-12-31', false],
    ['le premier jour', { ...promo, debut: jour('2027-01-01') }, '2027-01-01', true],
    ['le dernier jour, compris', { ...promo, fin: jour('2027-01-31') }, '2027-01-31', true],
    ['le lendemain du dernier jour', { ...promo, fin: jour('2027-01-31') }, '2027-02-01', false],
  ])('%s', (_, reglage, date, visible) => {
    expect(promoDuJour(reglage, date) !== null).toBe(visible)
  })

  test('donne au navigateur le dernier jour, pour qu’il cache une promo finie', () => {
    expect(
      promoDuJour({ ...promo, lien: '/formules', fin: jour('2027-01-31') }, '2027-01-02'),
    ).toEqual({ texte: promo.texte, lien: '/formules', fin: '2027-01-31' })
    expect(promoDuJour(promo, '2027-01-02')).toEqual({
      texte: promo.texte,
      lien: undefined,
      fin: undefined,
    })
  })
})
