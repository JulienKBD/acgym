import type { Config, Plugin } from 'payload'

/** Le bouton « Aperçu » montre cette page, brouillons compris (`src/site/lecture.ts`). */
export const apercuDe = (page: string) => `${page}?apercu=1`

const boutonApercu = {
  edit: { PreviewButton: '/contenu/ecrans/BoutonApercu#BoutonApercu' },
}

/**
 * Corrige ce qui gêne quelqu'un dont ce n'est pas le métier : onglet « API », listes coupées à dix
 * lignes alors qu'on les trie en les faisant glisser, aperçu caché derrière une icône.
 */
export const simplifierLesEcrans: Plugin = (config) => ({
  ...config,
  collections: config.collections?.map((collection) => ({
    ...collection,
    admin: {
      ...collection.admin,
      ...(collection.admin?.preview ? { components: boutonApercu } : {}),
      hideAPIURL: true,
      pagination: { defaultLimit: 50, limits: [50, 100] },
    },
  })),
  globals: config.globals?.map((reglage) => ({
    ...reglage,
    admin: {
      ...reglage.admin,
      ...(reglage.admin?.preview ? { components: { elements: boutonApercu.edit } } : {}),
      hideAPIURL: true,
    },
  })),
})

/** Les rares libellés de Payload que la traduction d'origine rend mal. */
export const LIBELLES = {
  general: {
    createNew: 'Ajouter',
    createNewLabel: 'Ajouter : {{label}}',
    creatingNewLabel: 'Nouvelle fiche : {{label}}',
    selectValue: 'Choisis…',
    true: 'Oui',
    false: 'Non',
  },
  fields: {
    chooseFromExisting: 'Choisir dans la liste',
  },
  // Courts, pour que « Publier » reste visible sur un téléphone.
  version: {
    publishChanges: 'Publier',
    saveDraft: 'Garder en brouillon',
  },
}

/** Le logo du club à la place de celui de Payload. */
export const IDENTITE = {
  components: {
    beforeDashboard: ['/contenu/ecrans/TableauDeBord#TableauDeBord'],
    graphics: {
      Logo: '/contenu/ecrans/Logo#Logo',
      Icon: '/contenu/ecrans/Logo#Icone',
    },
  },
  meta: {
    titleSuffix: ' · AC GYM',
    icons: [
      { rel: 'icon', type: 'image/svg+xml', url: '/icone.svg' },
      { rel: 'apple-touch-icon', url: '/icone-apple.png' },
    ],
  },
} satisfies Config['admin']
