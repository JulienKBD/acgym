import type { Payload } from 'payload'
import { beforeAll, expect, test } from 'vitest'
import { demarrerPayload, video } from './aides'
import { liaisonsDeTest } from './payload.config'

let payload: Payload
beforeAll(async () => {
  payload = await demarrerPayload()
})

const creer = (file = video()) =>
  payload.create({ collection: 'videos', data: { titre: 'Visite de la salle' }, file })

test('une vidéo envoyée est rangée, avec la version que R2 lui donne', async () => {
  const { filename, version } = await creer(video('avc1', 'Visite Été.MP4'))
  expect(filename).toBe('visite-ete.mp4')
  const rangee = await liaisonsDeTest.R2.head('visite-ete.mp4')
  expect(rangee!.etag.slice(0, 12)).toBe(version)
})

test.each([
  ['trop lourde', video('avc1', 'lourde.mp4', 25_000_001), '25 Mo'],
  ['au format iPhone, illisible ailleurs', video('hvc1', 'iphone.mp4'), 'H.264'],
])('%s : refusée, en disant quoi faire', async (_cas, file, conseil) => {
  await expect(creer(file)).rejects.toThrow(conseil)
})
