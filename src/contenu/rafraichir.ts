import type { Plugin } from 'payload'
import { cacheDuSite } from '../cache'

/** Ce que le visiteur ne voit jamais. Tout le reste, même ajouté plus tard, rafraîchit le site. */
const SANS_EFFET = ['demandes-essai', 'messages', 'utilisateurs', 'mesures']

const perimer = async () => {
  await cacheDuSite.perimerPages()
}

/**
 * Chaque enregistrement fait refaire les pages, brouillons compris. Les trier ne vaudrait pas la
 * peine : quand un brouillon attend, Payload ne dit pas si la version d'avant était en ligne.
 */
export const rafraichirLeSite: Plugin = (config) => ({
  ...config,
  collections: config.collections?.map((collection) =>
    SANS_EFFET.includes(collection.slug)
      ? collection
      : {
          ...collection,
          hooks: {
            ...collection.hooks,
            afterChange: [...(collection.hooks?.afterChange ?? []), perimer],
            afterDelete: [...(collection.hooks?.afterDelete ?? []), perimer],
          },
        },
  ),
  globals: config.globals?.map((reglage) => ({
    ...reglage,
    hooks: {
      ...reglage.hooks,
      afterChange: [...(reglage.hooks?.afterChange ?? []), perimer],
    },
  })),
})
