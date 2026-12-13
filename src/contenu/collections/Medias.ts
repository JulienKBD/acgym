import type { CollectionConfig } from 'payload'

export const Medias: CollectionConfig = {
  slug: 'medias',
  labels: { singular: 'Photo', plural: 'Photos' },
  admin: { group: 'Contenu du site' },
  access: { read: () => true },
  upload: {
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
    // Ces deux outils demandent sharp, indisponible sur Workers.
    crop: false,
    focalPoint: false,
  },
  fields: [
    {
      name: 'alt',
      label: 'Description de la photo',
      type: 'text',
      required: true,
      admin: {
        description:
          'Décris ce qu’on voit, en une phrase. Elle est lue aux personnes aveugles et par Google.',
      },
    },
  ],
}
