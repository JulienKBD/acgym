import type { Payload } from 'payload'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { creneauxDuClub, reserver } from '@/essai/reserver'
import { lireSaisie, type Saisie } from '@/essai/saisie'
import { instantReunion } from '@/lib/temps'
import { demarrerPayload } from './aides'

let payload: Payload
// Lundi 14 décembre 2026, 8 h à La Réunion.
const maintenant = instantReunion('2026-12-14', '08:00')

beforeAll(async () => {
  payload = await demarrerPayload()
  await payload.updateGlobal({
    slug: 'creneaux-essai',
    data: {
      plages: [{ jours: ['lundi', 'mardi'], premier: '9h', dernier: '11h' }],
      intervalle: 60,
      duree: 60,
      places: 1,
      delaiMinimum: 1,
      joursMax: 7,
    },
  })
})
beforeEach(async () => {
  for (const collection of ['demandes-essai', 'fermetures'] as const) {
    await payload.delete({ collection, where: { id: { exists: true } } })
  }
})

const brut = {
  prenom: ' Léa ',
  telephone: '+262 692 12 34 56',
  email: '',
  creneau: '2026-12-15T09:00',
  objectif: 'prise-de-muscle',
  consentement: true,
}
const saisie = (change: object = {}): Saisie => {
  const lue = lireSaisie({ ...brut, ...change })
  if (!lue.ok) throw new Error(JSON.stringify(lue.erreurs))
  return lue.saisie
}
const enBase = async () =>
  (await payload.find({ collection: 'demandes-essai', pagination: false })).docs
const heuresDeMardi = async () =>
  (await creneauxDuClub(payload, maintenant)).find(({ jour }) => jour === '2026-12-15')?.heures

describe('saisie', () => {
  test('remise au propre : espaces, téléphone, champs facultatifs', () => {
    expect(saisie()).toEqual({
      prenom: 'Léa',
      telephone: '0692 12 34 56',
      email: undefined,
      creneau: '2026-12-15T09:00',
      objectif: 'prise-de-muscle',
      consentement: true,
    })
  })

  test.each([
    ['prenom', ''],
    ['prenom', 'Gagne 500 € sur http://arnaque.example'],
    ['prenom', 'a'.repeat(51)],
    ['telephone', '12'],
    ['email', 'lea@'],
    ['creneau', undefined],
    ['creneau', 'demain'],
    ['objectif', 'autre'],
    ['consentement', false],
  ])('%s refusé : %s', (champ, valeur) => {
    const lue = lireSaisie({ ...brut, [champ]: valeur })
    expect(lue).toMatchObject({ ok: false, erreurs: { [champ]: expect.any(String) } })
    expect(Object.keys((lue as { erreurs: object }).erreurs)).toEqual([champ])
  })

  test.each([null, 'texte', []])('rien d’exploitable (%s) : refusé sans planter', (valeur) => {
    expect(lireSaisie(valeur).ok).toBe(false)
  })
})

describe('réserver', () => {
  test('la réservation est enregistrée, et le créneau n’est plus proposé', async () => {
    expect(await heuresDeMardi()).toEqual(['09:00', '10:00', '11:00'])
    expect(await reserver(payload, saisie(), maintenant)).toMatchObject({ ok: true })

    expect(await enBase()).toMatchObject([
      {
        prenom: 'Léa',
        telephone: '0692 12 34 56',
        creneau: '2026-12-15T05:00:00.000Z',
        statut: 'reserve',
        consentement: maintenant.toISOString(),
      },
    ])
    expect(await heuresDeMardi()).toEqual(['10:00', '11:00'])
  })

  test('un créneau pris, fermé ou jamais proposé est refusé', async () => {
    await reserver(payload, saisie(), maintenant)
    const autre = { telephone: '0693 00 00 01' }
    const pris = { ok: false, raison: 'pris' }
    expect(await reserver(payload, saisie(autre), maintenant)).toEqual(pris)
    for (const creneau of ['2026-12-15T03:00', '2026-12-16T09:00', '2026-12-14T08:00']) {
      expect(await reserver(payload, saisie({ ...autre, creneau }), maintenant)).toEqual(pris)
    }
    await payload.create({
      collection: 'fermetures',
      data: { motif: 'Travaux', debut: '2026-12-15T12:00:00.000Z' },
    })
    const a10h = saisie({ ...autre, creneau: '2026-12-15T10:00' })
    expect(await reserver(payload, a10h, maintenant)).toEqual(pris)
    expect(await enBase()).toHaveLength(1)
  })

  test('annuler libère le créneau', async () => {
    await reserver(payload, saisie(), maintenant)
    const { id } = (await enBase())[0]!
    await payload.update({ collection: 'demandes-essai', id, data: { statut: 'annule' } })
    expect(await heuresDeMardi()).toContain('09:00')
    // Et la même personne peut choisir une autre heure.
    const ailleurs = saisie({ creneau: '2026-12-15T11:00' })
    expect(await reserver(payload, ailleurs, maintenant)).toMatchObject({ ok: true })
  })

  test('une seule séance à venir par numéro, écrit d’une façon ou d’une autre', async () => {
    await reserver(payload, saisie(), maintenant)
    const encore = saisie({ telephone: '0692123456', creneau: '2026-12-15T11:00' })
    expect(await reserver(payload, encore, maintenant)).toEqual({ ok: false, raison: 'deja' })
    // Une semaine plus tard, la séance est passée.
    const apres = instantReunion('2026-12-21', '08:00')
    const suivante = saisie({ creneau: '2026-12-22T09:00' })
    expect(await reserver(payload, suivante, apres)).toMatchObject({ ok: true })
  })

  test('cinq personnes au même instant : une seule obtient la place', async () => {
    const resultats = await Promise.all(
      [1, 2, 3, 4, 5].map((n) =>
        reserver(payload, saisie({ telephone: `069200000${n}` }), maintenant),
      ),
    )
    expect(resultats.filter(({ ok }) => ok)).toHaveLength(1)
    expect(await enBase()).toHaveLength(1)
  })

  test('un double clic ne réserve qu’une fois', async () => {
    const envois = [saisie(), saisie({ creneau: '2026-12-15T11:00' })]
    const resultats = await Promise.all(envois.map((un) => reserver(payload, un, maintenant)))
    expect(resultats.filter(({ ok }) => ok)).toHaveLength(1)
    expect(await enBase()).toHaveLength(1)
  })
})
