import type { GlobalConfig } from 'payload'
import { direction, masqueSauf, publie } from '../acces'
import { champListe, champPhoto, reglagePublie } from '../champs'
import { apercuDe } from '../ecrans/presentation'

export const LaSalle: GlobalConfig = {
  slug: 'la-salle',
  typescript: { interface: 'LaSalle' },
  label: 'La salle',
  ...reglagePublie,
  admin: {
    group: 'Contenu du site',
    hidden: masqueSauf('admin', 'gerant'),
    preview: () => apercuDe('/la-salle'),
  },
  access: { read: publie, update: direction },
  fields: [
    {
      name: 'presentation',
      label: 'Présentation',
      type: 'textarea',
      maxLength: 500,
      admin: { rows: 4 },
    },
    champListe({
      name: 'zones',
      label: 'Zones',
      labels: { singular: 'Zone', plural: 'Zones' },
      maxRows: 6,
      admin: { description: 'Les trois premières s’affichent aussi sur l’accueil.' },
      fields: [
        { name: 'nom', label: 'Nom', type: 'text', required: true, maxLength: 30 },
        {
          name: 'description',
          label: 'Description',
          type: 'textarea',
          required: true,
          maxLength: 250,
        },
        champPhoto({ name: 'photo', label: 'Photo' }),
        {
          name: 'materiel',
          label: 'Matériel',
          type: 'text',
          hasMany: true,
          maxRows: 12,
          admin: { description: 'Écris un appareil, puis appuie sur Entrée.' },
        },
      ],
    }),
    {
      name: 'galerie',
      label: 'Galerie de photos',
      type: 'upload',
      relationTo: 'medias',
      hasMany: true,
      maxRows: 24,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'video',
          label: 'Vidéo',
          type: 'upload',
          relationTo: 'videos',
          admin: { width: '50%' },
        },
        champPhoto({
          name: 'affiche',
          label: 'Photo affichée avant la lecture',
          admin: { width: '50%', description: 'Sans elle, la vidéo n’apparaît pas sur le site.' },
        }),
      ],
    },
  ],
}
