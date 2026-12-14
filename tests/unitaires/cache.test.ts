import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { cacheDuSite } from '@/cache'

const CONTEXTE = Symbol.for('__cloudflare-context__')
const reussi = { success: true, errors: [] }

/** Fait croire au code qu'il tourne dans le Worker, avec ce cache. */
const dansLeWorkerAvec = (cache: object) => {
  vi.stubGlobal('navigator', { userAgent: 'Cloudflare-Workers' })
  vi.stubGlobal(CONTEXTE as unknown as string, { env: {}, cf: {}, ctx: { cache } })
}

let journal: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  journal = vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test('sur un ordinateur, sans cache, il ne se passe rien', async () => {
  await expect(cacheDuSite.perimerPages()).resolves.toBeUndefined()
  expect(journal).not.toHaveBeenCalled()
})

test('les pages sont marquées périmées, pas effacées : elles restent là si le site tombe', async () => {
  const cache = { invalidate: vi.fn(async () => reussi), purge: vi.fn(async () => reussi) }
  dansLeWorkerAvec(cache)

  await cacheDuSite.perimerPages()
  expect(cache.invalidate).toHaveBeenCalledWith({ tags: ['site'] })
  expect(cache.purge).not.toHaveBeenCalled()
  expect(journal).not.toHaveBeenCalled()
})

describe('un cache qui refuse n’empêche jamais d’enregistrer, mais laisse une trace', () => {
  const refus = {
    'réponse négative': async () => ({ success: false, errors: [{ code: 1, message: 'Trop' }] }),
    exception: async () => {
      throw new Error('Trop')
    },
  }

  test.each(Object.entries(refus))('%s', async (_, refuser) => {
    dansLeWorkerAvec({ invalidate: refuser, purge: refuser })

    await cacheDuSite.perimerPages()
    await cacheDuSite.effacerFichier('0123456789ab')
    expect(journal).toHaveBeenCalledTimes(2)
    expect(String(journal.mock.calls[0])).toContain('Trop')
  })
})
