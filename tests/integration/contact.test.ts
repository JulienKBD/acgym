import type { Payload } from 'payload'
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest'
import { traiterMessage } from '@/contact/traiter'
import { demarrerPayload } from './aides'

let payload: Payload
let envois: { to: string[]; reply_to?: string; subject: string; text: string; html: string }[]

beforeAll(async () => {
  payload = await demarrerPayload()
  await payload.updateGlobal({
    slug: 'creneaux-essai',
    data: {
      ...{ intervalle: 60, duree: 60, places: 1, delaiMinimum: 1, joursMax: 7 },
      emailNotification: 'club@exemple.re',
    },
  })
})

beforeEach(async () => {
  await payload.delete({ collection: 'messages', where: { id: { exists: true } } })
  envois = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (adresse: string, { body }: { body: string }) => {
      if (!adresse.endsWith('/emails')) {
        return Response.json({ success: JSON.parse(body).response === 'humain' })
      }
      envois.push(JSON.parse(body))
      return Response.json({ id: '1' })
    }),
  )
  vi.stubEnv('TURNSTILE_SECRET', 'secret')
  vi.stubEnv('RESEND_API_KEY', 'cle')
  vi.stubEnv('EMAIL_EXPEDITEUR', 'site@acgym.re')
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

const envoyer = async (change: object = {}) => {
  const reponse = await traiterMessage(
    payload,
    new Request('https://acgym.re/actions/contact', {
      method: 'POST',
      body: JSON.stringify({
        prenom: 'Léa',
        reponse: 'lea@exemple.re',
        message: 'Il y a un parking ?',
        jeton: 'humain',
        ...change,
      }),
    }),
  )
  return { statut: reponse.status, corps: (await reponse.json()) as Record<string, unknown> }
}
const messages = async () => (await payload.find({ collection: 'messages' })).docs

test('le message est rangé, et le club le reçoit avec de quoi répondre', async () => {
  expect(await envoyer()).toEqual({ statut: 201, corps: {} })
  expect(await messages()).toMatchObject([
    { prenom: 'Léa', reponse: 'lea@exemple.re', message: 'Il y a un parking ?', traite: false },
  ])
  expect(envois).toMatchObject([
    { to: ['club@exemple.re'], reply_to: 'lea@exemple.re', subject: 'Message de Léa' },
  ])
  expect(envois[0]!.text).toContain('Il y a un parking ?')
})

test('un téléphone suffit, rangé comme on le lit', async () => {
  await envoyer({ reponse: '+262 692 12 34 56' })
  expect(await messages()).toMatchObject([{ reponse: '0692 12 34 56' }])
  expect(envois[0]).not.toHaveProperty('reply_to')
})

test('le texte d’un visiteur ne devient jamais du code dans l’email', async () => {
  await envoyer({ message: '<img src=x onerror=alert(1)>' })
  expect(envois[0]!.html).not.toContain('<img')
})

test.each([
  [
    'ni email ni téléphone',
    { reponse: 'plus tard' },
    422,
    { erreurs: { reponse: expect.any(String) } },
  ],
  ['un message vide', { message: '  ' }, 422, { erreurs: { message: expect.any(String) } }],
  [
    'un message interminable',
    { message: 'a'.repeat(2001) },
    422,
    { erreurs: { message: expect.any(String) } },
  ],
  ['un robot', { jeton: 'robot' }, 403, { raison: 'robot' }],
  ['le champ piège rempli', { site: 'https://spam.example' }, 403, { raison: 'robot' }],
])('%s : refusé, rien n’est enregistré', async (_cas, change, statut, corps) => {
  expect(await envoyer(change)).toEqual({ statut, corps })
  expect(await messages()).toEqual([])
  expect(envois).toEqual([])
})

test('un email en panne ne fait pas perdre le message', async () => {
  const journal = vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubEnv('RESEND_URL', 'https://panne')
  vi.mocked(fetch).mockImplementation(async (adresse) => {
    if (String(adresse).startsWith('https://panne')) throw new Error('panne')
    return Response.json({ success: true })
  })
  expect((await envoyer()).statut).toBe(201)
  expect(await messages()).toHaveLength(1)
  journal.mockRestore()
})
