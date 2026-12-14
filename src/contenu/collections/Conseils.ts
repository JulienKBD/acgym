import type { CollectionConfig } from 'payload'
import { dateDuJour, jourReunion } from '../../lib/temps'
import { equipe, publie } from '../acces'
import { champAdresse, champCase, champJour, champPhoto, collectionPubliee } from '../champs'
import { apercuDe } from '../ecrans/presentation'

export const Categories: CollectionConfig = {
  slug: 'categories',
  typescript: { interface: 'Categorie' },
  labels: { singular: 'Catégorie', plural: 'Catégories d’articles' },
  orderable: true,
  admin: { useAsTitle: 'nom', defaultColumns: ['nom', 'slug'], group: 'Conseils' },
  access: { read: () => true, create: equipe, update: equipe, delete: equipe },
  fields: [
    { name: 'nom', label: 'Nom', type: 'text', required: true, maxLength: 40 },
    champAdresse('nom'),
  ],
}

export const Articles: CollectionConfig = {
  slug: 'articles',
  typescript: { interface: 'Article' },
  labels: { singular: 'Article', plural: 'Articles' },
  defaultSort: '-date',
  ...collectionPubliee,
  admin: {
    useAsTitle: 'titre',
    defaultColumns: ['titre', 'categorie', 'date', '_status'],
    group: 'Conseils',
    preview: ({ slug }) => (slug ? apercuDe(`/conseils/${String(slug)}`) : null),
  },
  access: { read: publie, create: equipe, update: equipe, delete: equipe },
  fields: [
    { name: 'titre', label: 'Titre', type: 'text', required: true, maxLength: 90 },
    {
      name: 'extrait',
      label: 'Résumé',
      type: 'textarea',
      required: true,
      maxLength: 200,
      admin: { description: 'Une ou deux phrases, affichées dans la liste et sur Google.' },
    },
    champPhoto({ name: 'couverture', label: 'Photo de couverture' }),
    { name: 'contenu', label: 'Texte de l’article', type: 'richText', required: true },
    champAdresse('titre'),
    {
      name: 'categorie',
      label: 'Catégorie',
      type: 'relationship',
      relationTo: 'categories',
      admin: { position: 'sidebar' },
    },
    champJour({
      name: 'date',
      label: 'Date de l’article',
      required: true,
      defaultValue: () => dateDuJour(jourReunion(new Date())),
      admin: { position: 'sidebar' },
    }),
    {
      name: 'auteur',
      label: 'Signé par',
      type: 'text',
      defaultValue: 'L’équipe AC GYM',
      maxLength: 60,
      admin: { position: 'sidebar' },
    },
    champCase({
      name: 'misEnAvant',
      label: 'Afficher en grand, en haut de la page Conseils',
      admin: { position: 'sidebar' },
    }),
    {
      name: 'seo',
      label: 'Pour Google et les réseaux sociaux',
      type: 'group',
      admin: {
        description:
          'Facultatif : le titre, le résumé et la photo de l’article servent par défaut.',
      },
      fields: [
        { name: 'titre', label: 'Titre', type: 'text', maxLength: 70 },
        { name: 'description', label: 'Description', type: 'textarea', maxLength: 160 },
      ],
    },
  ],
}
