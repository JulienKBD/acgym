import { spawnSync } from 'node:child_process'
import type { Migration } from 'payload'
import { expect, test } from 'vitest'
import { migrations } from '@/migrations'
import { viderLaBase } from '../../scripts/base'
import { demarrerPayload, MOT_DE_PASSE } from './aides'
import { liaisonsDeTest } from './payload.config'

test('une base remplie peut être vidée, puis recréée par les migrations', async () => {
  const payload = await demarrerPayload()
  const data = { email: 'equipe@exemple.re', password: MOT_DE_PASSE, role: 'admin' as const }
  await payload.create({ collection: 'utilisateurs', data })
  await payload.login({ collection: 'utilisateurs', data })

  await viderLaBase(liaisonsDeTest.D1)

  const { results } = await liaisonsDeTest.D1.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table'",
  ).all<{ name: string }>()
  const tables = results.map(({ name }) => name).filter((nom) => !/^(sqlite|_cf)_/.test(nom))
  expect(tables).toEqual([])

  await payload.db.migrate({ migrations: migrations as unknown as Migration[] })
  expect((await payload.count({ collection: 'utilisateurs' })).totalDocs).toBe(0)
})

test('la remise à neuf refuse de toucher aux données du club', () => {
  const { status, stderr } = spawnSync(
    'node',
    ['--import=tsx', 'scripts/remettre-a-neuf.ts'],
    // Sans configuration en ligne, un oubli du refus viserait une base locale inexistante.
    { env: { ...process.env, DONNEES: 'production', CONFIG_WRANGLER: 'inexistant.json' } },
  )
  expect(status).toBe(1)
  expect(stderr.toString()).toContain('effacerait les données du club')
})
