import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { verifierTurnstile } from '@/formulaires/turnstile'

const EN_LIGNE = 'https://acgym.re/actions/reserver'
let cloudflare: ReturnType<typeof vi.fn>

beforeEach(() => {
  cloudflare = vi.fn(async () => Response.json({ success: true }))
  vi.stubGlobal('fetch', cloudflare)
  vi.stubEnv('TURNSTILE_SECRET', 'secret')
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

test('un jeton valable passe, vérifié auprès de Cloudflare avec notre secret', async () => {
  expect(await verifierTurnstile('jeton', EN_LIGNE)).toBe(true)
  const [adresse, { body }] = cloudflare.mock.calls[0] as [string, { body: string }]
  expect(adresse).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify')
  expect(JSON.parse(body)).toEqual({ secret: 'secret', response: 'jeton' })
})

test('un jeton refusé, absent ou démesuré ne passe pas', async () => {
  cloudflare.mockResolvedValueOnce(Response.json({ success: false }))
  expect(await verifierTurnstile('jeton', EN_LIGNE)).toBe(false)
  for (const jeton of [undefined, '', 42, 'x'.repeat(3000)]) {
    expect(await verifierTurnstile(jeton, EN_LIGNE)).toBe(false)
  }
  expect(cloudflare).toHaveBeenCalledTimes(1)
})

test('Cloudflare ne répond pas : refusé, sans planter', async () => {
  cloudflare.mockRejectedValueOnce(new Error('panne'))
  expect(await verifierTurnstile('jeton', EN_LIGNE)).toBe(false)
})

test('pas encore configuré : permis en local, refusé en ligne', async () => {
  vi.stubEnv('TURNSTILE_SECRET', '')
  expect(await verifierTurnstile(undefined, 'http://localhost:3000/actions/reserver')).toBe(true)
  expect(await verifierTurnstile('jeton', EN_LIGNE)).toBe(false)
})
