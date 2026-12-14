import { experimental_readRawConfig } from 'wrangler'
import { expect, test } from 'vitest'
import { configEnLigne } from '../../scripts/en-ligne'

const { rawConfig } = experimental_readRawConfig({ config: 'wrangler.jsonc' })

const avecIdentifiants = {
  ...rawConfig,
  d1_databases: [{ binding: 'D1', database_name: 'acgym', database_id: 'id-du-site' }],
  previews: {
    ...rawConfig.previews,
    d1_databases: [{ binding: 'D1', database_name: 'acgym-apercu', database_id: 'id-des-apercus' }],
  },
}

test('production : la base et les photos du club, en ligne', () => {
  const config = configEnLigne(avecIdentifiants, 'production')

  expect(config.d1_databases).toEqual([
    { binding: 'D1', database_name: 'acgym', database_id: 'id-du-site', remote: true },
  ])
  expect(config.r2_buckets).toEqual([
    { binding: 'R2', bucket_name: 'acgym-medias', remote: true },
    { binding: 'SAUVEGARDES', bucket_name: 'acgym-sauvegardes', remote: true },
  ])
})

test('apercu : une base et un stockage à part', () => {
  const config = configEnLigne(avecIdentifiants, 'apercu')

  expect(config.d1_databases?.[0]).toMatchObject({ database_id: 'id-des-apercus', remote: true })
  expect(config.r2_buckets?.[0]).toMatchObject({ bucket_name: 'acgym-medias-apercu', remote: true })
})

test('refuse de partir si la base en ligne n’est pas encore créée', () => {
  const sansIdentifiant = {
    ...avecIdentifiants,
    d1_databases: [
      {
        binding: 'D1',
        database_name: 'acgym',
        database_id: '00000000-0000-0000-0000-000000000000',
      },
    ],
  }
  expect(() => configEnLigne(sansIdentifiant, 'production')).toThrow(
    /acgym.*docs\/exploitation\.md/,
  )
})

test('wrangler.jsonc ne branche jamais un aperçu sur les données du club', () => {
  const noms = ({ d1_databases = [], r2_buckets = [] }: typeof rawConfig.previews & object) => [
    ...d1_databases.map(({ database_name }) => database_name),
    ...r2_buckets.map(({ bucket_name }) => bucket_name),
  ]
  const duSite = noms(rawConfig as typeof rawConfig.previews & object)
  const desApercus = noms(rawConfig.previews ?? {})

  expect(desApercus).toHaveLength(2)
  expect(desApercus.filter((nom) => duSite.includes(nom))).toEqual([])
})
