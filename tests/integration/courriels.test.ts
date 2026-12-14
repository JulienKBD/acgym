import { handleEndpoints, type Payload } from 'payload'
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { prevenir } from '@/essai/courriels'
import type { DemandeEssai } from '@/payload-types'
import { creerEquipe, demarrerPayload } from './aides'
import config from './payload.config'

let payload: Payload
type Envoi = { to: string[]; from: string; subject: string; html: string; text: string }
let envois: Envoi[]
let resend: ReturnType<typeof vi.fn>

beforeAll(async () => {
  payload = await demarrerPayload()
  await payload.updateGlobal({
    slug: 'infos-club',
    data: {
      rue: '8 rue Georgette Vassor',
      codePostal: '97427',
      ville: 'L’Étang-Salé',
      telephone: '0262 10 03 89',
      horaires: [{ jours: ['lundi'], ouverture: '4h', fermeture: '24h' }],
      _status: 'published',
    },
  })
  await payload.updateGlobal({
    slug: 'creneaux-essai',
    data: {
      intervalle: 30,
      duree: 90,
      places: 1,
      delaiMinimum: 1,
      joursMax: 7,
      aApporter: ['Une serviette'],
      emailNotification: 'club@exemple.re',
    },
  })
})

beforeEach(() => {
  envois = []
  resend = vi.fn(async (_adresse: string, { body }: { body: string }) => {
    envois.push(JSON.parse(body))
    return Response.json({ id: '1' })
  })
  vi.stubGlobal('fetch', resend)
  vi.stubEnv('RESEND_API_KEY', 'cle-de-test')
  vi.stubEnv('EMAIL_EXPEDITEUR', 'reservation@acgym.re')
  vi.stubEnv('URL_SITE', 'https://acgym.re')
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

const reservation = (change: Partial<DemandeEssai> = {}) =>
  ({
    id: 7,
    prenom: 'Léa',
    telephone: '0692 12 34 56',
    email: 'lea@exemple.re',
    creneau: '2026-12-15T05:30:00.000Z',
    objectif: 'prise-de-muscle',
    statut: 'reserve',
    ...change,
  }) as DemandeEssai

describe('après une réservation', () => {
  test('le club et la personne reçoivent chacun leur email', async () => {
    await prevenir(payload, reservation())
    const pour = (adresse: string) => envois.find(({ to }) => to.includes(adresse))!

    const club = pour('club@exemple.re')
    expect(club.subject).toBe('Essai réservé : Léa, mardi 15 décembre à 9h30')
    expect(club.text).toContain('0692 12 34 56')
    expect(club.text).toContain('Prendre du muscle')
    expect(club.html).toContain('href="https://acgym.re/admin/collections/demandes-essai/7"')

    const lea = pour('lea@exemple.re')
    expect(lea.subject).toBe('C’est réservé : mardi 15 décembre à 9h30')
    expect(lea.text).toContain('8 rue Georgette Vassor, 97427 L’Étang-Salé')
    expect(lea.text).toContain('Une serviette')
    expect(lea.text).toContain('0262 10 03 89')
    expect(lea.from).toBe('AC GYM <reservation@acgym.re>')
    expect(resend.mock.calls[0]?.[0]).toBe('https://api.resend.com/emails')
  })

  test('sans adresse laissée, seul le club est prévenu', async () => {
    await prevenir(payload, reservation({ email: null }))
    expect(envois.map(({ to }) => to)).toEqual([['club@exemple.re']])
  })

  test('ce que la personne écrit ne devient jamais du code', async () => {
    await prevenir(payload, reservation({ prenom: '<img src=x onerror=alert(1)>' }))
    for (const { html } of envois) {
      expect(html).not.toContain('<img')
      expect(html).toContain('&lt;img')
    }
  })

  test('un service d’email en panne ne fait pas échouer la réservation, et ne journalise personne', async () => {
    const journal = vi.spyOn(console, 'error').mockImplementation(() => {})
    resend.mockRejectedValueOnce(new Error('panne'))
    resend.mockResolvedValueOnce(new Response('non', { status: 500 }))
    await expect(prevenir(payload, reservation())).resolves.toBeUndefined()
    const ecrit = journal.mock.calls.flat().join(' ')
    expect(ecrit).toContain('Email non envoyé')
    expect(ecrit).not.toMatch(/Léa|0692|lea@|club@/)
    journal.mockRestore()
  })

  test('sans clé Resend, rien ne part', async () => {
    vi.stubEnv('RESEND_API_KEY', '')
    const journal = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await prevenir(payload, reservation())
    expect(resend).not.toHaveBeenCalled()
    journal.mockRestore()
  })
})

test('« Mot de passe oublié » envoie un vrai email', async () => {
  await creerEquipe(payload)
  const reponse = await handleEndpoints({
    config,
    request: new Request('https://acgym.re/api/utilisateurs/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Host: 'acgym.re' },
      body: JSON.stringify({ email: 'gerant@exemple.re' }),
    }),
  })
  expect(reponse.status).toBe(200)
  expect(envois).toHaveLength(1)
  expect(envois[0]).toMatchObject({ to: ['gerant@exemple.re'] })
  expect(envois[0]!.html).toContain('https://acgym.re/admin/reset/')
})
