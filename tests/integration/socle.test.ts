import type { Payload } from 'payload'
import { beforeAll, describe, expect, test } from 'vitest'
import { demarrerPayload, MOT_DE_PASSE } from './aides'

let payload: Payload

beforeAll(async () => {
  payload = await demarrerPayload()
})

describe('comptes du back-office', () => {
  const compte = { email: 'equipe@exemple.re', password: MOT_DE_PASSE, role: 'admin' as const }

  beforeAll(async () => {
    await payload.create({ collection: 'utilisateurs', data: compte })
  })

  test('un compte créé permet de se connecter, pour deux heures', async () => {
    const session = await payload.login({ collection: 'utilisateurs', data: compte })

    expect(session.user?.email).toBe(compte.email)
    const heures = ((session.exp ?? 0) * 1000 - Date.now()) / 3_600_000
    expect(heures).toBeCloseTo(2, 1)
  })

  test('la lecture d’un compte ne renvoie ni mot de passe, ni sel, ni sessions', async () => {
    const { docs } = await payload.find({ collection: 'utilisateurs' })

    expect(docs).toHaveLength(1)
    for (const champ of ['password', 'hash', 'salt', 'resetPasswordToken']) {
      expect(docs[0]).not.toHaveProperty(champ)
    }
  })

  test('cinq mots de passe faux verrouillent le compte, même avec le bon ensuite', async () => {
    const victime = { ...compte, email: 'verrou@exemple.re' }
    await payload.create({ collection: 'utilisateurs', data: victime })

    for (let essai = 0; essai < 5; essai++) {
      await expect(
        payload.login({ collection: 'utilisateurs', data: { ...victime, password: 'faux' } }),
      ).rejects.toThrow()
    }

    await expect(payload.login({ collection: 'utilisateurs', data: victime })).rejects.toThrow(
      /verrouillé/,
    )
  })
})

describe('configuration', () => {
  test('GraphQL est désactivé', () => {
    expect(payload.config.graphQL.disable).toBe(true)
  })

  test('l’admin n’existe qu’en français', () => {
    expect(Object.keys(payload.config.i18n.supportedLanguages)).toEqual(['fr'])
    expect(payload.config.i18n.fallbackLanguage).toBe('fr')
  })

  test('le thème est fixé : Payload n’ajoute donc pas de script en ligne', () => {
    expect(payload.config.admin.theme).toBe('light')
  })

  test('le schéma ne change que par migration', () => {
    expect(payload.db).toHaveProperty('push', false)
  })
})
