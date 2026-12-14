import type { Payload } from 'payload'
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest'
import { traiterReservation } from '@/essai/formulaire'
import { creneauxDuClub } from '@/essai/reserver'
import * as mesures from '@/mesures/mesures'
import { demarrerPayload } from './aides'

let payload: Payload
let creneau: string

vi.mock('@/mesures/mesures', { spy: true })

beforeAll(async () => {
  payload = await demarrerPayload()
  const tous = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'] as const
  await payload.updateGlobal({
    slug: 'creneaux-essai',
    data: {
      plages: [{ jours: [...tous], premier: '9h', dernier: '18h' }],
      ...{ intervalle: 60, duree: 60, places: 1, delaiMinimum: 1, joursMax: 7 },
    },
  })
  const [, demain] = await creneauxDuClub(payload, new Date())
  creneau = `${demain!.jour}T${demain!.heures[0]}`
})

beforeEach(async () => {
  await payload.delete({ collection: 'demandes-essai', where: { id: { exists: true } } })
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_adresse: string, { body }: { body: string }) =>
      Response.json({ success: JSON.parse(body).response === 'humain' }),
    ),
  )
  vi.stubEnv('TURNSTILE_SECRET', 'secret')
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

const envoyer = async (change: object = {}) => {
  const reponse = await traiterReservation(
    payload,
    new Request('https://acgym.re/actions/reserver', {
      method: 'POST',
      body: JSON.stringify({
        prenom: 'Léa',
        telephone: '0692123456',
        creneau,
        consentement: true,
        jeton: 'humain',
        ...change,
      }),
    }),
  )
  return { statut: reponse.status, corps: (await reponse.json()) as Record<string, unknown> }
}
const combien = async () => (await payload.count({ collection: 'demandes-essai' })).totalDocs

test('tout est bon : réservé, et la réponse ne renvoie aucune donnée personnelle', async () => {
  expect(await envoyer()).toEqual({ statut: 201, corps: { creneau } })
  expect(await combien()).toBe(1)
})

test.each([
  ['une saisie fausse', { telephone: '12' }, 422, { erreurs: { telephone: expect.any(String) } }],
  ['un robot refusé par Turnstile', { jeton: 'robot' }, 403, { raison: 'robot' }],
  ['le champ piège rempli', { site: 'https://spam.example' }, 403, { raison: 'robot' }],
  ['un créneau qui n’existe pas', { creneau: '2020-01-01T09:00' }, 409, { raison: 'pris' }],
])('%s : refusé, rien n’est enregistré', async (_cas, change, statut, corps) => {
  expect(await envoyer(change)).toEqual({ statut, corps })
  expect(await combien()).toBe(0)
})

test('un envoi illisible ou démesuré est refusé sans planter', async () => {
  for (const body of ['', '{', 'x'.repeat(20_000)]) {
    const requete = new Request('https://acgym.re/actions/reserver', { method: 'POST', body })
    expect((await traiterReservation(payload, requete)).status).toBe(422)
  }
})

test('les champs réservés à l’équipe ne se remplissent pas depuis le site', async () => {
  await envoyer({ statut: 'inscrit', notes: 'piraté' })
  const { docs } = await payload.find({ collection: 'demandes-essai' })
  expect(docs[0]).toMatchObject({ statut: 'reserve' })
  expect(docs[0]!.notes ?? null).toBeNull()
})

test('un compteur en panne ne fait pas échouer la réservation', async () => {
  const journal = vi.spyOn(console, 'error').mockImplementation(() => {})
  const panne = vi.spyOn(mesures, 'compter').mockRejectedValueOnce(new Error('panne'))
  expect((await envoyer()).statut).toBe(201)
  expect(panne).toHaveBeenCalledOnce()
  journal.mockRestore()
})
