import type { Payload } from 'payload'
import { beforeAll, describe, expect, test } from 'vitest'
import { JOURS } from '@/lib/temps'
import { amorcer } from '../../scripts/donnees/amorcer'
import { demarrerPayload } from './aides'

let payload: Payload

beforeAll(async () => {
  payload = await demarrerPayload()
  await amorcer(payload)
})

const visiteur = { overrideAccess: false, user: null } as const
const parOrdre = { sort: '_order', pagination: false } as const

describe('un visiteur trouve dès le départ', () => {
  test('les vrais prix du club, dans l’ordre d’affichage', async () => {
    const { docs } = await payload.find({ collection: 'formules', ...parOrdre, ...visiteur })
    const prix = docs.map(({ nom, prix, prixParrainage, unite }) => [
      nom,
      prix,
      prixParrainage ?? null,
      unite,
    ])
    expect(prix).toEqual([
      ['Abonnement annuel', 39.9, 34.9, 'mois'],
      ['Sans engagement', 49.9, null, 'mois'],
      ['Week Pass', 25, null, 'semaine'],
      ['Day Pass', 10, null, 'seance'],
      ['Frais d’inscription', 50, null, 'unique'],
    ])
    expect(docs.filter(({ miseEnAvant }) => miseEnAvant).map(({ nom }) => nom)).toEqual([
      'Abonnement annuel',
    ])
  })

  test('les coordonnées et les horaires', async () => {
    const infos = await payload.findGlobal({ slug: 'infos-club', ...visiteur })
    expect(infos).toMatchObject({
      rue: '8 rue Georgette Vassor',
      codePostal: '97427',
      telephone: '+262262100389',
      email: 'contact@acgym.re',
      facebook: 'https://www.facebook.com/AnabolicConceptGym',
      instagram: 'https://www.instagram.com/acgym.re/',
    })
    expect(infos.horaires).toHaveLength(1)
    expect(infos.horaires?.[0]).toMatchObject({
      jours: [...JOURS],
      ouverture: '04:00',
      fermeture: '00:00',
    })
  })

  test('l’accueil, sa photo, la salle et les textes pour Google', async () => {
    const accueil = await payload.findGlobal({ slug: 'accueil', ...visiteur })
    expect(`${accueil.titre} ${accueil.titreAccent}`).toBe(
      'Entraîne-toi quand tu veux. 4h – minuit, 7j/7.',
    )
    expect(accueil.photo).toMatchObject({ alt: expect.stringContaining('haltère') })
    expect(accueil.objectifs).toHaveLength(4)
    expect(accueil.etapes).toHaveLength(3)

    const salle = await payload.findGlobal({ slug: 'la-salle', ...visiteur })
    expect(salle.zones?.map(({ nom }) => nom)).toEqual(['Cardio', 'Musculation', 'Cross-training'])

    const seo = await payload.findGlobal({ slug: 'seo', ...visiteur })
    expect(seo.titre).toBe('Salle de sport à L’Étang-Salé — AC GYM')
  })
})

test('rien n’est inventé : ni avis, ni coach, ni cours, ni note Google', async () => {
  for (const collection of ['avis', 'coachs', 'cours', 'articles', 'demandes-essai'] as const) {
    expect((await payload.count({ collection })).totalDocs, collection).toBe(0)
  }
  const { noteGoogle, nombreAvis } = await payload.findGlobal({ slug: 'infos-club' })
  expect([noteGoogle ?? null, nombreAvis ?? null]).toEqual([null, null])
})

describe('questions fréquentes', () => {
  const questions = (statut: 'published' | 'draft') =>
    payload
      .find({ collection: 'faq', ...parOrdre, where: { _status: { equals: statut } } })
      .then(({ docs }) => docs)

  test('celles dont on connaît la réponse sont en ligne, sans aucun prix recopié', async () => {
    const enLigne = await questions('published')
    expect(enLigne.length).toBeGreaterThanOrEqual(5)
    for (const { question, reponse } of enLigne) {
      expect(reponse, question).toBeTruthy()
      // Un prix se change dans « Formules » : recopié ici, il deviendrait faux sans prévenir.
      expect(reponse, question).not.toMatch(/\d\s*€/)
    }
  })

  test('les autres attendent le club, et ne peuvent pas être publiées sans réponse', async () => {
    const aCompleter = await questions('draft')
    expect(aCompleter.length).toBeGreaterThanOrEqual(4)
    for (const { id, reponse } of aCompleter) {
      expect(reponse ?? null).toBeNull()
      await expect(
        payload.update({ collection: 'faq', id, data: { _status: 'published' } }),
      ).rejects.toThrow(/Réponse/)
    }
  })
})

test('relancer la commande ne double rien et n’écrase rien', async () => {
  const compter = async () => [
    (await payload.count({ collection: 'formules' })).totalDocs,
    (await payload.count({ collection: 'faq' })).totalDocs,
    (await payload.count({ collection: 'medias' })).totalDocs,
  ]
  const avant = await compter()
  const { docs } = await payload.find({
    collection: 'formules',
    where: { nom: { equals: 'Day Pass' } },
  })
  const id = docs[0]!.id
  const enLigne = { _status: 'published' as const }
  await payload.update({ collection: 'formules', id, data: { prix: 12, ...enLigne } })
  await payload.updateGlobal({ slug: 'infos-club', data: { rue: '9 rue Neuve', ...enLigne } })

  await amorcer(payload)

  expect(await compter()).toEqual(avant)
  expect((await payload.findByID({ collection: 'formules', id })).prix).toBe(12)
  expect((await payload.findGlobal({ slug: 'infos-club' })).rue).toBe('9 rue Neuve')
})
