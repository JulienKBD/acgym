import type { CollectionConfig } from 'payload'
import { direction, masqueSauf, publie } from '../acces'
import { champPhoto, collectionPubliee } from '../champs'
import { apercuDe } from '../ecrans/presentation'

export const Coachs: CollectionConfig = {
  slug: 'coachs',
  typescript: { interface: 'Coach' },
  labels: { singular: 'Coach', plural: 'Coachs' },
  orderable: true,
  ...collectionPubliee,
  admin: {
    useAsTitle: 'nom',
    defaultColumns: ['nom', 'specialites', '_status'],
    group: 'Contenu du site',
    hidden: masqueSauf('admin', 'gerant'),
    preview: () => apercuDe('/'),
  },
  access: { read: publie, create: direction, update: direction, delete: direction },
  fields: [
    { name: 'nom', label: 'Prénom ou nom', type: 'text', required: true, maxLength: 40 },
    champPhoto({ name: 'photo', label: 'Photo' }),
    {
      name: 'specialites',
      label: 'Spécialités',
      type: 'text',
      hasMany: true,
      maxRows: 5,
      admin: { description: 'Écris une spécialité, puis appuie sur Entrée.' },
    },
    { name: 'bio', label: 'Présentation', type: 'textarea', maxLength: 400 },
  ],
}
