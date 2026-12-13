import type { CollectionConfig } from 'payload'
import { equipe, publie } from '../acces'
import { collectionPubliee } from '../champs'
import { apercuDe } from '../ecrans/presentation'

const PAGES = [
  { value: 'accueil', label: 'Accueil', adresse: '/' },
  { value: 'formules', label: 'Formules', adresse: '/formules' },
  { value: 'essai', label: 'Séance d’essai', adresse: '/essai' },
]

export const Faq: CollectionConfig = {
  slug: 'faq',
  typescript: { interface: 'Question' },
  labels: { singular: 'Question', plural: 'Questions fréquentes' },
  orderable: true,
  ...collectionPubliee,
  admin: {
    useAsTitle: 'question',
    defaultColumns: ['question', 'pages', '_status'],
    group: 'Contenu du site',
    description:
      'Sur le site, l’ordre est celui de la liste : fais glisser les lignes pour le changer.',
    preview: ({ pages }) => {
      const premiere = PAGES.find(({ value }) => (pages as string[] | undefined)?.includes(value))
      return apercuDe(premiere?.adresse ?? '/')
    },
  },
  access: { read: publie, create: equipe, update: equipe, delete: equipe },
  fields: [
    { name: 'question', label: 'Question', type: 'text', required: true, maxLength: 120 },
    {
      name: 'reponse',
      label: 'Réponse',
      type: 'textarea',
      required: true,
      maxLength: 800,
      admin: { rows: 5, description: 'Deux ou trois phrases. Tutoie, comme au club.' },
    },
    {
      name: 'pages',
      label: 'Afficher sur',
      type: 'select',
      hasMany: true,
      required: true,
      defaultValue: ['accueil'],
      options: PAGES.map(({ value, label }) => ({ value, label })),
    },
  ],
}
