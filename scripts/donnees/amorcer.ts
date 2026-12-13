import { readFile } from 'node:fs/promises'
import type { GlobalSlug, Payload } from 'payload'
import {
  ACCUEIL,
  CRENEAUX_ESSAI,
  FORMULES,
  INFOS_CLUB,
  LA_SALLE,
  PHOTO_ACCUEIL,
  QUESTIONS,
  SEO,
} from './contenu'

const enLigne = { _status: 'published' } as const

/** Remplit ce qui est encore vide. Ce que le club a déjà saisi n'est ni modifié, ni complété. */
export async function amorcer(payload: Payload): Promise<void> {
  const vide = async (collection: 'formules' | 'faq') =>
    (await payload.count({ collection })).totalDocs === 0
  const jamaisRempli = async (slug: GlobalSlug) =>
    !(await payload.findGlobal({ slug, depth: 0 })).updatedAt

  if (await vide('formules')) {
    for (const formule of FORMULES) {
      await payload.create({ collection: 'formules', data: { ...formule, ...enLigne } })
    }
  }
  if (await vide('faq')) {
    for (const { reponse, ...question } of QUESTIONS) {
      await (reponse
        ? payload.create({ collection: 'faq', data: { ...question, reponse, ...enLigne } })
        : payload.create({ collection: 'faq', data: question, draft: true }))
    }
  }

  if (await jamaisRempli('infos-club')) {
    await payload.updateGlobal({ slug: 'infos-club', data: { ...INFOS_CLUB, ...enLigne } })
  }
  if (await jamaisRempli('accueil')) {
    const photo = await creerPhoto(payload)
    await payload.updateGlobal({ slug: 'accueil', data: { ...ACCUEIL, photo, ...enLigne } })
  }
  if (await jamaisRempli('la-salle')) {
    await payload.updateGlobal({ slug: 'la-salle', data: { ...LA_SALLE, ...enLigne } })
  }
  if (await jamaisRempli('seo')) {
    await payload.updateGlobal({ slug: 'seo', data: SEO })
  }
  if (await jamaisRempli('creneaux-essai')) {
    await payload.updateGlobal({ slug: 'creneaux-essai', data: CRENEAUX_ESSAI })
  }
}

async function creerPhoto(payload: Payload): Promise<number> {
  const data = await readFile(new URL('haltere.webp', import.meta.url))
  const { id } = await payload.create({
    collection: 'medias',
    data: PHOTO_ACCUEIL,
    file: { data, name: 'haltere.webp', mimetype: 'image/webp', size: data.length },
  })
  return id
}
