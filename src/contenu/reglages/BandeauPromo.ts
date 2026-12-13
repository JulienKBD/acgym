import type { GlobalConfig } from 'payload'
import { direction, masqueSauf, publie } from '../acces'
import { champCase, champDernierJour, champJour, reglagePublie } from '../champs'
import { apercuDe } from '../ecrans/presentation'

export const PAGES_DU_SITE = [
  { value: '/essai', label: 'Réserver un essai' },
  { value: '/formules', label: 'Formules et prix' },
  { value: '/planning', label: 'Planning' },
  { value: '/la-salle', label: 'La salle' },
  { value: '/conseils', label: 'Conseils' },
  { value: '/contact', label: 'Contact' },
] as const

export const BandeauPromo: GlobalConfig = {
  slug: 'bandeau-promo',
  typescript: { interface: 'BandeauPromo' },
  label: 'Bandeau promo',
  ...reglagePublie,
  admin: {
    group: 'Tarifs et promos',
    hidden: masqueSauf('admin', 'gerant'),
    preview: () => apercuDe('/'),
    description:
      'Une ligne en haut de toutes les pages. Elle apparaît et disparaît toute seule aux dates choisies.',
  },
  access: { read: publie, update: direction },
  fields: [
    champCase({ name: 'actif', label: 'Afficher le bandeau' }),
    {
      name: 'texte',
      label: 'Texte',
      type: 'text',
      maxLength: 90,
      validate: (
        valeur: string | null | undefined,
        { siblingData }: { siblingData: { actif?: boolean } },
      ) =>
        valeur || !siblingData.actif
          ? true
          : 'Écris le texte à afficher, ou décoche « Afficher le bandeau ».',
    },
    {
      name: 'lien',
      label: 'Au clic, ouvrir la page',
      type: 'select',
      options: [...PAGES_DU_SITE],
      admin: { description: 'Facultatif.' },
    },
    {
      type: 'row',
      fields: [
        champJour({
          name: 'debut',
          label: 'Premier jour',
          admin: { width: '50%', description: 'Vide : tout de suite.' },
        }),
        champDernierJour(
          {
            name: 'fin',
            label: 'Dernier jour',
            admin: { width: '50%', description: 'Compris. Vide : jusqu’à ce que tu le décoches.' },
          },
          'debut',
        ),
      ],
    },
  ],
}
