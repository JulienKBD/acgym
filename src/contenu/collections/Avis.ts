import type { CollectionConfig, NumberFieldSingleValidation } from 'payload'
import { number } from 'payload/shared'
import { equipe, publie } from '../acces'
import { champCase, champJour, champPhoto, collectionPubliee } from '../champs'
import { apercuDe } from '../ecrans/presentation'

const noteEntiere: NumberFieldSingleValidation = (valeur, options) =>
  typeof valeur === 'number' && !Number.isInteger(valeur)
    ? 'Choisis un nombre d’étoiles entier, de 1 à 5.'
    : number(valeur, options)

export const Avis: CollectionConfig = {
  slug: 'avis',
  typescript: { interface: 'Avis' },
  labels: { singular: 'Avis', plural: 'Avis des membres' },
  orderable: true,
  ...collectionPubliee,
  admin: {
    useAsTitle: 'prenom',
    defaultColumns: ['prenom', 'note', 'texte', 'misEnAvant', '_status'],
    group: 'Contenu du site',
    preview: () => apercuDe('/'),
    description: 'Uniquement de vrais avis, publiés avec l’accord de la personne.',
  },
  access: { read: publie, create: equipe, update: equipe, delete: equipe },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'prenom',
          label: 'Prénom',
          type: 'text',
          required: true,
          maxLength: 30,
          admin: { width: '50%' },
        },
        {
          name: 'note',
          label: 'Étoiles, de 1 à 5',
          type: 'number',
          required: true,
          min: 1,
          max: 5,
          validate: noteEntiere,
          admin: { step: 1, width: '50%' },
        },
      ],
    },
    {
      name: 'texte',
      label: 'Avis',
      type: 'textarea',
      required: true,
      maxLength: 500,
      admin: { description: 'Recopie les mots de la personne, sans les réécrire.' },
    },
    {
      name: 'resultat',
      label: 'Résultat obtenu',
      type: 'text',
      maxLength: 60,
      admin: { description: 'Facultatif, et seulement si la personne l’a dit elle-même.' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'source',
          label: 'D’où vient cet avis ?',
          type: 'select',
          required: true,
          options: [
            { value: 'google', label: 'Google' },
            { value: 'sur-place', label: 'Donné au club' },
          ],
          admin: { width: '50%' },
        },
        champJour({ name: 'date', label: 'Date de l’avis', admin: { width: '50%' } }),
      ],
    },
    champPhoto({ name: 'photo', label: 'Photo de la personne (facultatif)' }),
    champCase({ name: 'misEnAvant', label: 'Afficher sur la page d’accueil' }),
    champCase({
      name: 'accord',
      label: 'La personne accepte que son avis soit publié sur le site',
      validate: (valeur) =>
        valeur === true ||
        'Demande l’accord de la personne, puis coche cette case pour publier son avis.',
    }),
  ],
}
