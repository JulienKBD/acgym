import { APIError, type CollectionConfig } from 'payload'
import { cacheDuSite } from '../../cache'
import { nomPropre } from '../../images/adresses'
import { direction, masqueSauf } from '../acces'
import { versionDuFichier } from '../version'

/** Au-delà, la mémoire du Worker ne suffit plus pour recevoir le fichier. */
const POIDS_MAX = 25_000_000

const refuser = (message: string) => new APIError(message, 413, undefined, true)

export const Videos: CollectionConfig = {
  slug: 'videos',
  typescript: { interface: 'Video' },
  labels: { singular: 'Vidéo', plural: 'Vidéos' },
  admin: {
    group: 'Contenu du site',
    hidden: masqueSauf('admin', 'gerant'),
    defaultColumns: ['filename', 'titre', 'updatedAt'],
    description: 'Un fichier MP4 de 25 Mo au plus, environ une minute.',
  },
  access: { read: () => true, create: direction, update: direction, delete: direction },
  upload: { mimeTypes: ['video/mp4'] },
  fields: [
    {
      name: 'titre',
      label: 'Ce que montre la vidéo',
      type: 'text',
      required: true,
      maxLength: 80,
      admin: { description: 'Exemple : « Visite de la salle ». Affiché sur le bouton de lecture.' },
    },
    versionDuFichier.champ,
  ],
  hooks: {
    beforeOperation: [
      ({ req }) => {
        if (!req.file) return
        const { data, size, name } = req.file
        if (size > POIDS_MAX) {
          throw refuser('Cette vidéo dépasse 25 Mo. Coupe-la, ou exporte-la en 720p.')
        }
        if (data.includes('hvc1') || data.includes('hev1')) {
          throw refuser(
            'Beaucoup de téléphones ne savent pas lire cette vidéo. Exporte-la en MP4 « H.264 ».',
          )
        }
        req.file = { ...req.file, name: nomPropre(name) }
      },
    ],
    beforeChange: [versionDuFichier.calculer],
    afterChange: [
      async ({ doc, previousDoc }) => {
        if (!previousDoc?.version || previousDoc.version === doc.version) return
        await cacheDuSite.effacerFichier(previousDoc.version)
      },
    ],
    afterDelete: [({ doc }) => cacheDuSite.effacerFichier(doc.version)],
  },
}
