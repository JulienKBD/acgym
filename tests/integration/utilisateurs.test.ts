import type { Payload } from 'payload'
import { beforeAll, describe, expect, test } from 'vitest'
import type { Role } from '@/contenu/acces'
import { creerEquipe, demarrerPayload, erreursDe, MOT_DE_PASSE, type Membre } from './aides'

let payload: Payload
let equipe: Record<Role, Membre>

const compte = (email: string, role: Role) => ({ email, password: MOT_DE_PASSE, role })

beforeAll(async () => {
  payload = await demarrerPayload()
})

test('le premier compte d’une base est administrateur, quel que soit le rôle demandé', async () => {
  const premier = await payload.create({
    collection: 'utilisateurs',
    data: compte('premier@exemple.re', 'accueil'),
  })
  expect(premier.role).toBe('admin')
  // Il a fait son temps : un vrai administrateur prend la suite avec `creerEquipe`.
  equipe = await creerEquipe(payload)
  expect(equipe.accueil.role).toBe('accueil')
  await payload.delete({ collection: 'utilisateurs', id: premier.id })
})

describe.each(['gerant', 'accueil'] as const)('%s', (role) => {
  const options = () => ({
    collection: 'utilisateurs' as const,
    user: equipe[role],
    overrideAccess: false,
  })

  test('ne voit que son propre compte', async () => {
    const { docs } = await payload.find(options())
    expect(docs.map(({ email }) => email)).toEqual([`${role}@exemple.re`])
  })

  test('change son mot de passe, mais pas son rôle', async () => {
    const data = { password: 'un-autre-mot-de-passe', role: 'admin' as const }
    await payload.update({ ...options(), id: equipe[role].id, data })

    const login = { email: `${role}@exemple.re`, password: 'un-autre-mot-de-passe' }
    const { user } = await payload.login({ collection: 'utilisateurs', data: login })
    expect(user?.role).toBe(role)
  })

  test('ne crée, ne modifie et ne supprime aucun autre compte', async () => {
    const { id } = equipe.admin
    const data = compte('ami@exemple.re', 'admin')
    await expect(payload.create({ ...options(), data })).rejects.toThrow()
    await expect(payload.update({ ...options(), id, data })).rejects.toThrow()
    await expect(payload.delete({ ...options(), id })).rejects.toThrow()
    await expect(payload.delete({ ...options(), id: equipe[role].id })).rejects.toThrow()
  })
})

test('un visiteur ne voit aucun compte', async () => {
  await expect(
    payload.find({ collection: 'utilisateurs', overrideAccess: false }),
  ).rejects.toThrow()
})

describe('mot de passe', () => {
  const collection = 'utilisateurs' as const

  test('moins de 12 caractères : refusé partout où on le choisit', async () => {
    const { id, email } = equipe.accueil
    const password = 'onze-lettre'
    const data = { ...compte('court@exemple.re', 'accueil'), password }
    const token = await payload.forgotPassword({ collection, data: { email }, disableEmail: true })

    for (const operation of [
      () => payload.create({ collection, data }),
      () => payload.update({ collection, id, data: { password } }),
      () => payload.resetPassword({ collection, data: { password, token }, overrideAccess: true }),
    ]) {
      expect((await erreursDe(operation())).password).toMatch(/au moins 12 caractères/)
    }
  })

  // Au-delà de 100 000 itérations, Cloudflare refuse le calcul en production, mais pas en local :
  // tout marcherait ici, et plus personne ne pourrait se connecter en ligne.
  test('est chiffré dans la limite permise par Cloudflare', async () => {
    const enBase = await payload.db.findOne<{ id: number; hash: string }>({
      collection,
      where: { email: { equals: equipe.admin.email } },
    })
    expect(enBase?.hash).toMatch(/^pbkdf2-sha256-100k-v1:/)
  })
})

describe('dernier administrateur', () => {
  const dernier = /Il doit rester au moins un administrateur/

  test('ne peut être ni supprimé, ni rétrogradé, même par lui-même', async () => {
    const { id } = equipe.admin
    const options = { collection: 'utilisateurs' as const, id, user: equipe.admin }

    await expect(payload.delete(options)).rejects.toThrow(dernier)
    await expect(payload.update({ ...options, data: { role: 'gerant' } })).rejects.toThrow(dernier)
    expect((await payload.findByID(options)).role).toBe('admin')
  })

  test('peut partir une fois qu’un autre est nommé', async () => {
    await payload.create({
      collection: 'utilisateurs',
      data: compte('releve@exemple.re', 'admin'),
    })
    const { id } = equipe.admin

    const { role } = await payload.update({
      collection: 'utilisateurs',
      id,
      data: { role: 'gerant' },
    })
    expect(role).toBe('gerant')
  })
})
