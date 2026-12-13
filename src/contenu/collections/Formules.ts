import type { CollectionConfig, NumberFieldSingleValidation } from 'payload'
import { number } from 'payload/shared'
import { direction, masqueSauf, publie } from '../acces'
import { champCase, champListe, collectionPubliee } from '../champs'
import { apercuDe } from '../ecrans/presentation'

const prixCorrect: NumberFieldSingleValidation = (valeur, options) => {
  if (typeof valeur === 'number') {
    if (valeur < 0) return 'Un prix ne peut pas être négatif.'
    if (Math.abs(valeur * 100 - Math.round(valeur * 100)) > 1e-6) {
      return 'Deux chiffres après la virgule au maximum.'
    }
  }
  return number(valeur, options)
}

const prixParrainageCorrect: NumberFieldSingleValidation = (valeur, options) => {
  const { prix } = options.siblingData as { prix?: number }
  return typeof valeur === 'number' && typeof prix === 'number' && valeur >= prix
    ? 'Le prix avec parrainage doit être plus bas que le prix normal.'
    : prixCorrect(valeur, options)
}

export const Formules: CollectionConfig = {
  slug: 'formules',
  typescript: { interface: 'Formule' },
  labels: { singular: 'Formule', plural: 'Formules et prix' },
  orderable: true,
  ...collectionPubliee,
  admin: {
    useAsTitle: 'nom',
    defaultColumns: ['nom', 'prix', 'unite', 'miseEnAvant', '_status'],
    group: 'Tarifs et promos',
    hidden: masqueSauf('admin', 'gerant'),
    preview: () => apercuDe('/formules'),
    description:
      'Sur le site, l’ordre est celui de la liste : fais glisser les lignes pour le changer.',
  },
  access: { read: publie, create: direction, update: direction, delete: direction },
  fields: [
    { name: 'nom', label: 'Nom', type: 'text', required: true, maxLength: 40 },
    {
      type: 'row',
      fields: [
        {
          name: 'prix',
          label: 'Prix en euros',
          type: 'number',
          required: true,
          validate: prixCorrect,
          admin: {
            step: 0.01,
            width: '50%',
            components: { Cell: '/contenu/ecrans/Cellules#CellulePrix' },
          },
        },
        {
          name: 'unite',
          label: 'Payé',
          type: 'select',
          required: true,
          defaultValue: 'mois',
          admin: { width: '50%' },
          options: [
            { value: 'mois', label: 'Chaque mois' },
            { value: 'semaine', label: 'Pour une semaine' },
            { value: 'seance', label: 'Pour une séance' },
            { value: 'unique', label: 'Une seule fois (frais)' },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'prixParrainage',
          label: 'Prix avec parrainage',
          type: 'number',
          validate: prixParrainageCorrect,
          admin: {
            step: 0.01,
            width: '50%',
            description: 'Facultatif. Affiché en premier quand il est rempli.',
          },
        },
        {
          name: 'engagement',
          label: 'Engagement',
          type: 'select',
          required: true,
          defaultValue: 'sans-objet',
          admin: { width: '50%' },
          options: [
            { value: 'annuel', label: 'Engagement d’un an' },
            { value: 'sans', label: 'Sans engagement' },
            { value: 'sans-objet', label: 'Ne rien afficher' },
          ],
        },
      ],
    },
    champCase({
      name: 'miseEnAvant',
      label: 'Mettre cette formule en avant',
      admin: { description: 'À réserver à une seule formule, sinon plus rien ne ressort.' },
    }),
    {
      name: 'badge',
      label: 'Petite étiquette',
      type: 'text',
      maxLength: 24,
      admin: {
        description: 'Facultatif. Exemple : « Meilleur prix ». Uniquement ce qui est vrai.',
      },
    },
    champListe({
      name: 'avantages',
      label: 'Ce qui est compris',
      labels: { singular: 'Avantage', plural: 'Avantages' },
      maxRows: 8,
      fields: [{ name: 'texte', label: 'Texte', type: 'text', required: true, maxLength: 80 }],
    }),
    {
      name: 'conditions',
      label: 'Conditions',
      type: 'textarea',
      maxLength: 300,
      admin: { description: 'Facultatif. Affichées en petit sous la formule.' },
    },
  ],
}
