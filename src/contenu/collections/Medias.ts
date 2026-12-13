import { createHash } from 'node:crypto'
import { APIError, type CollectionConfig } from 'payload'
import { cacheDuSite } from '../../cache'
import { adresseImage, nomPropre } from '../../images/adresses'
import { estCouchee } from '../../images/orientation'
import { effacerTailles } from '../../images/servir'
import { direction, equipe } from '../acces'

/** Limite de Cloudflare Images pour une photo à redimensionner. */
const POIDS_MAX = 20_000_000

export const creerMedias = (R2: R2Bucket): CollectionConfig => ({
  slug: 'medias',
  labels: { singular: 'Photo', plural: 'Photos' },
  typescript: { interface: 'Photo' },
  admin: { group: 'Contenu du site', defaultColumns: ['filename', 'alt', 'updatedAt'] },
  access: { read: () => true, create: equipe, update: equipe, delete: direction },
  upload: {
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
    // Ces deux outils demandent sharp, indisponible sur Workers.
    crop: false,
    focalPoint: false,
    adminThumbnail: ({ doc }) =>
      adresseImage(doc as { filename: string; version: string }, 320, 'webp'),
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
    {
      name: 'cadrage',
      label: 'Quand la photo est recadrée, garder surtout',
      type: 'select',
      required: true,
      defaultValue: 'centre',
      options: [
        { value: 'centre', label: 'Le centre' },
        { value: 'haut', label: 'Le haut (un visage, par exemple)' },
        { value: 'bas', label: 'Le bas' },
        { value: 'gauche', label: 'La gauche' },
        { value: 'droite', label: 'La droite' },
      ],
    },
    {
      // Début de l'empreinte MD5 du fichier, que R2 calcule aussi de son côté.
      name: 'version',
      type: 'text',
      access: { create: () => false, update: () => false },
      admin: { hidden: true },
    },
  ],
  hooks: {
    beforeOperation: [
      ({ req }) => {
        if (!req.file) return
        if (req.file.size > POIDS_MAX) {
          throw new APIError(
            'Cette photo dépasse 20 Mo. Envoie une version plus légère.',
            413,
            undefined,
            true,
          )
        }
        req.file = { ...req.file, name: nomPropre(req.file.name) }
      },
    ],
    beforeChange: [
      ({ data, req }) => {
        if (!req.file) return data
        const version = createHash('md5').update(req.file.data).digest('hex').slice(0, 12)
        return estCouchee(req.file.data)
          ? { ...data, version, width: data.height, height: data.width }
          : { ...data, version }
      },
    ],
    afterChange: [
      async ({ doc, previousDoc }) => {
        if (!previousDoc?.version || previousDoc.version === doc.version) return
        await effacerTailles(R2, previousDoc.filename)
        await cacheDuSite.effacerPhoto(previousDoc.version)
      },
    ],
    afterDelete: [
      async ({ doc }) => {
        await effacerTailles(R2, doc.filename)
        await cacheDuSite.effacerPhoto(doc.version)
      },
    ],
  },
})
