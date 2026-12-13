import { afterEach, expect, test, vi } from 'vitest'
import { obtenirLiaisons } from '@/liaisons'

afterEach(() => {
  vi.unstubAllEnvs()
})

test('pendant le build, lire la base échoue avec une explication', async () => {
  vi.stubEnv('NEXT_PHASE', 'phase-production-build')

  const { D1, R2 } = await obtenirLiaisons()

  expect(() => D1.prepare('SELECT 1')).toThrow(/D1\.prepare pendant le build.*rendue à la demande/)
  expect(() => R2.get('photo.jpg')).toThrow(/R2\.get pendant le build/)
})
