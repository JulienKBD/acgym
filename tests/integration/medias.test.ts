import { readFileSync } from 'node:fs'
import type { File, Payload } from 'payload'
import { beforeAll, describe, expect, test } from 'vitest'
import { demarrerPayload } from './aides'
import { liaisonsDeTest } from './payload.config'

const { R2 } = liaisonsDeTest

let payload: Payload

beforeAll(async () => {
  payload = await demarrerPayload()
})

const fichier = (nom: string, name = nom, mimetype = 'image/jpeg'): File => {
  const data = readFileSync(`tests/images/${nom}`)
  return { data, name, mimetype, size: data.length }
}

const envoyer = (file: File, alt = 'Espace musculation') =>
  payload.create({ collection: 'medias', data: { alt, cadrage: 'centre' }, file })

const tailles = async (nom: string) =>
  (await R2.list({ prefix: `tailles/${nom}/` })).objects.map(({ key }) => key)

describe('envoi d’une photo', () => {
  test('la version est l’empreinte du fichier rangé dans R2', async () => {
    const media = await envoyer(fichier('paysage.jpg', 'Salle Été (1).JPG'))
    const range = await R2.head('salle-ete-1.jpg')

    expect(media.filename).toBe('salle-ete-1.jpg')
    expect(media.version).toMatch(/^[0-9a-f]{12}$/)
    expect(range?.etag.slice(0, 12)).toBe(media.version)
    expect([media.width, media.height]).toEqual([1600, 900])
  })

  test('une photo prise en portrait par un téléphone garde ses vraies proportions', async () => {
    const media = await envoyer(fichier('portrait-telephone.jpg'))
    expect([media.width, media.height]).toEqual([600, 800])
  })

  test('la liste de l’admin affiche une miniature, pas l’original', async () => {
    const media = await envoyer(fichier('paysage.jpg', 'miniature.jpg'))
    expect(media.thumbnailURL).toBe(`/images/320/${media.version}/miniature.jpg.webp`)
  })

  test('la description est obligatoire', async () => {
    await expect(envoyer(fichier('paysage.jpg'), '')).rejects.toThrow(/Description de la photo/)
  })

  test('SVG refusé : il peut contenir des scripts', async () => {
    const data = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>')
    const svg = { data, size: data.length, mimetype: 'image/svg+xml', name: 'logo.svg' }
    await expect(envoyer(svg)).rejects.toThrow()
  })

  test('une page web déguisée en photo est refusée', async () => {
    const data = Buffer.from('<!DOCTYPE html><script>alert(1)</script>')
    const piege = { data, size: data.length, mimetype: 'image/jpeg', name: 'photo.jpg' }
    await expect(envoyer(piege)).rejects.toThrow()
  })

  test('une photo de plus de 20 Mo est refusée avec un message clair', async () => {
    const lourde = { ...fichier('paysage.jpg', 'lourde.jpg'), size: 20_000_001 }
    await expect(envoyer(lourde)).rejects.toThrow(/20 Mo/)
  })
})

describe('vie d’une photo', () => {
  test('remplacer la photo change sa version et efface ses anciennes tailles', async () => {
    const avant = await envoyer(fichier('paysage.jpg', 'facade.jpg'))
    await R2.put(`tailles/facade.jpg/${avant.version}/320.webp`, 'ancienne taille')

    const apres = await payload.update({
      collection: 'medias',
      id: avant.id,
      data: {},
      file: fichier('portrait-telephone.jpg', 'facade.jpg'),
    })

    expect(apres.version).not.toBe(avant.version)
    expect(await tailles('facade.jpg')).toEqual([])
  })

  test('modifier la description ne touche ni à la version, ni aux tailles', async () => {
    const avant = await envoyer(fichier('paysage.jpg', 'cardio.jpg'))
    const taille = `tailles/cardio.jpg/${avant.version}/320.webp`
    await R2.put(taille, 'taille')

    const apres = await payload.update({
      collection: 'medias',
      id: avant.id,
      data: { alt: 'Espace cardio' },
    })

    expect(apres.version).toBe(avant.version)
    expect(await tailles('cardio.jpg')).toEqual([taille])
  })

  test('supprimer la photo efface l’original et toutes ses tailles', async () => {
    const media = await envoyer(fichier('paysage.jpg', 'a-supprimer.jpg'))
    await R2.put(`tailles/a-supprimer.jpg/${media.version}/320.webp`, 'taille')

    await payload.delete({ collection: 'medias', id: media.id })

    expect(await R2.head('a-supprimer.jpg')).toBeNull()
    expect(await tailles('a-supprimer.jpg')).toEqual([])
  })
})
