import type { GlobalConfig } from 'payload'
import { direction, masqueSauf } from '../acces'
import { champPhoto } from '../champs'

export const Seo: GlobalConfig = {
  slug: 'seo',
  typescript: { interface: 'Seo' },
  label: 'Google et partage',
  versions: { max: 20 },
  admin: {
    group: 'Réglages',
    hidden: masqueSauf('admin', 'gerant'),
    description: 'Ce que Google, Facebook et WhatsApp affichent quand une page n’a rien de précis.',
  },
  access: { read: () => true, update: direction },
  fields: [
    {
      name: 'titre',
      label: 'Titre de l’accueil dans Google',
      type: 'text',
      required: true,
      maxLength: 70,
    },
    {
      name: 'description',
      label: 'Description',
      type: 'textarea',
      required: true,
      maxLength: 160,
    },
    champPhoto({
      name: 'image',
      label: 'Photo de partage',
      admin: { description: 'Une photo en largeur, d’au moins 1 200 pixels.' },
    }),
  ],
}
