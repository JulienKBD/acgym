import { afterAll, beforeAll, expect, test } from 'vitest'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { createTestHarness } from 'wrangler'

const SITE = 'https://acgym.re'
const octets = new TextEncoder().encode('0123456789')
const version = createHash('md5').update(octets).digest('hex').slice(0, 12)

const serveur = createTestHarness({
  root: fileURLToPath(new URL('../..', import.meta.url)),
  workers: [
    {
      config: {
        name: 'videos-test',
        main: 'src/porte/index.ts',
        compatibility_date: '2026-12-01',
        compatibility_flags: ['nodejs_compat'],
        alias: { 'moteur-next': './tests/porte/moteur-factice.ts' },
        vars: { URL_SITE: SITE },
        r2_buckets: [{ binding: 'R2', bucket_name: 'videos-test' }],
      },
    },
  ],
})
beforeAll(async () => {
  await serveur.listen()
  const { R2 } = await serveur.getWorker<{ R2: R2Bucket }>().getEnv()
  await R2.put('visite.mp4', octets)
  await R2.put('photo.jpg', octets)
})
afterAll(() => serveur.close())

const demander = (chemin: string, headers: Record<string, string> = {}, method = 'GET') =>
  serveur.getWorker().fetch(`${SITE}/videos/${chemin}`, { headers, method })

test('entière : lisible un an sans la redemander', async () => {
  const reponse = await demander(`${version}/visite.mp4`)
  expect(reponse.status).toBe(200)
  expect(Object.fromEntries(reponse.headers)).toMatchObject({
    'content-type': 'video/mp4',
    'accept-ranges': 'bytes',
    'cache-control': 'public, max-age=31536000, immutable',
    'x-content-type-options': 'nosniff',
  })
  // Permet de l'effacer du cache quand le club la retire.
  expect(reponse.headers.get('Cache-Tag')).toBe(`fichier-${version}`)
  expect(await reponse.text()).toBe('0123456789')
})

// Safari refuse de lire une vidéo dont le serveur ne sait pas donner un morceau.
test.each([
  ['bytes=0-1', 'bytes 0-1/10', '01'],
  ['bytes=7-', 'bytes 7-9/10', '789'],
  ['bytes=-2', 'bytes 8-9/10', '89'],
  ['bytes=5-99', 'bytes 5-9/10', '56789'],
])('par morceaux : %s', async (Range, attendu, contenu) => {
  const reponse = await demander(`${version}/visite.mp4`, { Range })
  expect(reponse.status).toBe(206)
  expect(reponse.headers.get('Content-Range')).toBe(attendu)
  expect(await reponse.text()).toBe(contenu)
})

test('un morceau après la fin est refusé', async () => {
  const reponse = await demander(`${version}/visite.mp4`, { Range: 'bytes=10-' })
  expect(reponse.status).toBe(416)
  expect(reponse.headers.get('Content-Range')).toBe('bytes */10')
})

test('un navigateur qui demande seulement les en-têtes ne reçoit pas la vidéo', async () => {
  const reponse = await demander(`${version}/visite.mp4`, {}, 'HEAD')
  expect(reponse.status).toBe(200)
  expect(await reponse.text()).toBe('')
})

test.each([
  ['version inventée', '000000000000/visite.mp4'],
  ['autre fichier du stockage', `${version}/photo.jpg`],
  ['absente', `${version}/absente.mp4`],
])('%s : introuvable', async (_cas, chemin) => {
  const reponse = await demander(chemin)
  expect(reponse.status).toBe(404)
  expect(reponse.headers.get('Cache-Control')).toBe('private, no-store')
})
