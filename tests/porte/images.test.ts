import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createTestHarness } from 'wrangler'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'

const serveur = createTestHarness({
  root: fileURLToPath(new URL('../..', import.meta.url)),
  workers: [
    {
      config: {
        name: 'images-test',
        main: 'tests/porte/serveur-images.ts',
        compatibility_date: '2026-12-01',
        r2_buckets: [{ binding: 'R2', bucket_name: 'images-test' }],
        images: { binding: 'IMAGES' },
      },
    },
  ],
})

let R2: R2Bucket

const photo = (nom: string) => {
  const octets = readFileSync(`tests/images/${nom}`)
  return { octets, version: createHash('md5').update(octets).digest('hex').slice(0, 12) }
}
const paysage = photo('paysage.jpg')
const petite = photo('petite.png')

const demander = (chemin: string) => serveur.getWorker().fetch(`https://acgym.re/images/${chemin}`)
const rangees = async () => (await R2.list({ prefix: 'tailles/' })).objects.map(({ key }) => key)

beforeAll(async () => {
  await serveur.listen()
  R2 = (await serveur.getWorker<{ R2: R2Bucket }>().getEnv()).R2
})
afterAll(() => serveur.close())

beforeEach(async () => {
  const { objects } = await R2.list()
  await Promise.all(objects.map(({ key }) => R2.delete(key)))
  await R2.put('paysage.jpg', new Uint8Array(paysage.octets))
  await R2.put('petite.png', new Uint8Array(petite.octets))
})

test('première demande : image réduite, convertie, gardée un an, et rangée pour la suite', async () => {
  const reponse = await demander(`320/${paysage.version}/paysage.jpg.webp`)

  expect(reponse.status).toBe(200)
  expect(reponse.headers.get('Content-Type')).toBe('image/webp')
  expect(reponse.headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable')
  expect(reponse.headers.get('Cache-Tag')).toBe(`fichier-${paysage.version}`)
  expect(reponse.headers.get('Test-Format')).toBe('image/webp')
  expect(reponse.headers.get('Test-Largeur')).toBe('320')
  expect(await rangees()).toEqual([`tailles/paysage.jpg/${paysage.version}/320.webp`])
})

test('demandes suivantes : servies sans nouvelle transformation', async () => {
  const chemin = `320/${paysage.version}/paysage.jpg.avif`
  const premiere = await (await demander(chemin)).arrayBuffer()
  // Sans l'original, une nouvelle transformation serait impossible.
  await R2.delete('paysage.jpg')
  const seconde = await demander(chemin)

  expect(seconde.headers.get('Content-Type')).toBe('image/avif')
  expect(await seconde.arrayBuffer()).toEqual(premiere)
})

test('une petite photo n’est pas agrandie', async () => {
  const reponse = await demander(`1080/${petite.version}/petite.png.webp`)
  expect(reponse.headers.get('Test-Largeur')).toBe('100')
})

test.each([
  ['version inventée', `320/000000000000/paysage.jpg.webp`],
  ['photo absente', `320/${paysage.version}/absente.jpg.webp`],
  ['largeur libre', `321/${paysage.version}/paysage.jpg.webp`],
])('%s : introuvable, et rien n’est transformé', async (_cas, chemin) => {
  const reponse = await demander(chemin)

  expect(reponse.status).toBe(404)
  expect(reponse.headers.get('Cache-Control')).toBeNull()
  expect(await rangees()).toEqual([])
})
