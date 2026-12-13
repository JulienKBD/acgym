import type { Payload } from 'payload'
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { cacheDuSite } from '@/cache'
import { demarrerPayload, MOT_DE_PASSE, photo } from './aides'

let payload: Payload
const perimerPages = vi.spyOn(cacheDuSite, 'perimerPages')

beforeAll(async () => {
  payload = await demarrerPayload()
})

beforeEach(() => {
  perimerPages.mockClear()
})

const formule = {
  nom: 'Abonnement',
  prix: 39.9,
  unite: 'mois' as const,
  engagement: 'annuel' as const,
}
const collection = 'formules' as const
const enLigne = { _status: 'published' as const }
const enBrouillon = { _status: 'draft' as const }

const publier = () => payload.create({ collection, data: { ...formule, ...enLigne } })

/** Le prix que lit un visiteur, ou `undefined` si la formule n'est pas en ligne. */
async function prixPublic(id: number) {
  const { docs } = await payload.find({
    collection,
    where: { id: { equals: id } },
    overrideAccess: false,
  })
  return docs[0]?.prix
}

describe('les pages sont refaites quand l’équipe', () => {
  test('publie, modifie ou supprime un contenu', async () => {
    const { id } = await publier()
    expect(perimerPages).toHaveBeenCalledTimes(1)

    await payload.update({ collection, id, data: { prix: 42, ...enLigne } })
    expect(perimerPages).toHaveBeenCalledTimes(2)

    await payload.delete({ collection, id })
    expect(perimerPages).toHaveBeenCalledTimes(3)
  })

  test('retire du site une formule dont un brouillon attendait', async () => {
    const { id } = await publier()
    await payload.update({ collection, id, data: { prix: 45 }, draft: true })
    perimerPages.mockClear()

    await payload.update({ collection, id, data: enBrouillon })
    expect(await prixPublic(id)).toBeUndefined()
    expect(perimerPages).toHaveBeenCalledOnce()
  })

  test('change un réglage, ou la description d’une photo', async () => {
    await payload.updateGlobal({
      slug: 'bandeau-promo',
      data: { actif: true, texte: 'Promo de test', ...enLigne },
    })
    expect(perimerPages).toHaveBeenCalledTimes(1)

    const { id } = await payload.create({
      collection: 'medias',
      data: { alt: 'Salle', cadrage: 'centre' },
      file: photo('petite.png'),
    })
    perimerPages.mockClear()
    await payload.update({ collection: 'medias', id, data: { alt: 'Espace musculation' } })
    expect(perimerPages).toHaveBeenCalledOnce()
  })
})

test('une réservation ou un compte ne change aucune page', async () => {
  await payload.create({
    collection: 'demandes-essai',
    data: {
      prenom: 'Prénom',
      telephone: '0692 12 34 56',
      creneau: '2026-12-15T14:30:00.000Z',
      statut: 'reserve',
    },
  })
  await payload.create({
    collection: 'utilisateurs',
    data: { email: 'admin@exemple.re', password: MOT_DE_PASSE, role: 'admin' },
  })
  expect(perimerPages).not.toHaveBeenCalled()
})

test('un brouillon laisse l’ancien prix en ligne jusqu’à sa publication', async () => {
  const { id } = await publier()

  await payload.update({ collection, id, data: { prix: 45 }, draft: true })
  expect(await prixPublic(id)).toBe(39.9)

  await payload.update({ collection, id, data: { prix: 45, ...enLigne } })
  expect(await prixPublic(id)).toBe(45)
})
