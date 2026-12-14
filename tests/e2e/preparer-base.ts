/** Remplit la base des tests e2e : schéma, données de départ du club, comptes de l'équipe, une photo. */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { getPayload, type Migration } from 'payload'
import { getPlatformProxy } from 'wrangler'
import { amorcer } from '../../scripts/donnees/amorcer'
import { construireConfig } from '../../src/contenu/config'
import { dateDuJour, JOURS } from '../../src/lib/temps'
import { migrations } from '../../src/migrations'
import { COMPTES, DOSSIER_DES_DONNEES } from './reglages'

const cloudflare = await getPlatformProxy<Cloudflare.Env>({
  // `wrangler dev --persist-to X` range ses données dans X/v3.
  persist: { path: path.join(DOSSIER_DES_DONNEES, 'v3') },
  remoteBindings: false,
})

const payload = await getPayload({ config: construireConfig(cloudflare.env) })
await payload.db.migrate({ migrations: migrations as unknown as Migration[] })
await amorcer(payload)

await payload.updateGlobal({
  slug: 'creneaux-essai',
  data: { emailNotification: 'essais@exemple.re' },
})

for (const data of Object.values(COMPTES)) {
  await payload.create({ collection: 'utilisateurs', data })
}

const data = readFileSync('tests/images/paysage.jpg')
const { id: photo } = await payload.create({
  collection: 'medias',
  data: { alt: 'Espace musculation', cadrage: 'centre' },
  file: { data, name: 'espace-musculation.jpg', mimetype: 'image/jpeg', size: data.length },
})

// Le strict minimum d'un MP4 : il s'envoie et se demande, mais ne montre rien.
const mp4 = Buffer.alloc(200)
mp4.writeUInt32BE(24, 0)
mp4.write('ftypisom', 4, 'latin1')
mp4.write('isomiso2', 16, 'latin1')
const { id: video } = await payload.create({
  collection: 'videos',
  data: { titre: 'Visite de la salle' },
  file: { data: mp4, name: 'visite.mp4', mimetype: 'video/mp4', size: mp4.length },
})
await payload.updateGlobal({
  slug: 'la-salle',
  data: { video, affiche: photo, galerie: [photo], _status: 'published' },
})

const type = async (nom: string) =>
  (await payload.create({ collection: 'types-cours', data: { nom } })).id
const cardio = await type('Cardio')
const renfo = await type('Renforcement')
for (const jour of JOURS) {
  const cours = { jour, niveau: 'tous', _status: 'published' } as const
  await payload.create({
    collection: 'cours',
    data: { ...cours, nom: `Cycling du ${jour}`, type: cardio, debut: '18h', fin: '19h' },
  })
  if (jour === 'dimanche') continue
  await payload.create({
    collection: 'cours',
    data: { ...cours, nom: `Pilates du ${jour}`, type: renfo, debut: '7h30', fin: '8h30' },
  })
}

const { id: categorie } = await payload.create({
  collection: 'categories',
  data: { nom: 'Nutrition' },
})
const paragraphe = (text: string) => ({
  type: 'paragraph',
  version: 1,
  children: [{ type: 'text', text, version: 1 }],
})
for (const [titre, date] of [
  ['Bien manger avant une séance', '2026-11-02'],
  ['Reprendre le sport en douceur', '2026-10-05'],
] as const) {
  await payload.create({
    collection: 'articles',
    data: {
      titre,
      extrait: 'Trois repères simples pour commencer.',
      date: dateDuJour(date),
      couverture: photo,
      categorie: date === '2026-11-02' ? categorie : undefined,
      contenu: {
        root: {
          type: 'root',
          version: 1,
          direction: null,
          format: '',
          indent: 0,
          children: [
            paragraphe('Mange deux heures avant.'),
            { ...paragraphe('Et après ?'), type: 'heading', tag: 'h2' },
            paragraphe('Bois de l’eau.'),
          ],
        },
      },
      _status: 'published',
    },
  })
}

await payload.destroy()
await cloudflare.dispose()
process.exit(0)
