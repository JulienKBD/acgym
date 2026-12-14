import type { Payload } from 'payload'
import { beforeAll, expect, test, vi } from 'vitest'
import { cacheDuSite } from '@/cache'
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

test('supprimée ou remplacée, l’ancienne vidéo disparaît aussi du cache de Cloudflare', async () => {
  const effacer = vi.spyOn(cacheDuSite, 'effacerFichier').mockResolvedValue(undefined)
  const { id, version } = await creer(video('avc1', 'a-effacer.mp4', 300))
  await payload.update({ collection: 'videos', id, data: { titre: 'Autre titre' } })
  expect(effacer).not.toHaveBeenCalled()

  const nouvelle = await payload.update({
    collection: 'videos',
    id,
    data: {},
    file: video('avc1', 'neuve.mp4', 400),
  })
  expect(effacer).toHaveBeenLastCalledWith(version)
  await payload.delete({ collection: 'videos', id })
  expect(effacer).toHaveBeenLastCalledWith(nouvelle.version)
})
