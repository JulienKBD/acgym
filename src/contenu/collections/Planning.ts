import type { CollectionConfig } from 'payload'
import { JOURS, minutes, type Jour } from '../../lib/temps'
import { equipe, publie } from '../acces'
import {
  champDernierJour,
  champHeure,
  champJour,
  champJourDeSemaine,
  collectionPubliee,
  heureVoisine,
} from '../champs'
import { apercuDe } from '../ecrans/presentation'

const MINUIT = 24 * 60

export const TypesCours: CollectionConfig = {
  slug: 'types-cours',
  typescript: { interface: 'TypeCours' },
  labels: { singular: 'Type de cours', plural: 'Types de cours' },
  orderable: true,
  admin: {
    useAsTitle: 'nom',
    group: 'Planning',
    description: 'Ils servent de filtres au-dessus du planning.',
  },
  access: { read: () => true, create: equipe, update: equipe, delete: equipe },
  fields: [
    { name: 'nom', label: 'Nom', type: 'text', required: true, unique: true, maxLength: 30 },
  ],
}

export const Cours: CollectionConfig = {
  slug: 'cours',
  typescript: { interface: 'Cours' },
  labels: { singular: 'Cours', plural: 'Cours de la semaine' },
  defaultSort: 'rang',
  ...collectionPubliee,
  admin: {
    useAsTitle: 'nom',
    defaultColumns: ['nom', 'jour', 'debut', 'fin', 'coach', '_status'],
    group: 'Planning',
    preview: () => apercuDe('/planning'),
    description:
      'Un cours par créneau. Pour répéter un cours un autre jour, ouvre-le et duplique-le.',
  },
  access: { read: publie, create: equipe, update: equipe, delete: equipe },
  hooks: {
    beforeChange: [
      ({ data, originalDoc }) => {
        const { jour, debut } = { ...originalDoc, ...data } as { jour?: Jour; debut?: string }
        const rang = jour && debut ? JOURS.indexOf(jour) * MINUIT + minutes(debut) : null
        return { ...data, rang }
      },
    ],
  },
  fields: [
    { name: 'nom', label: 'Nom du cours', type: 'text', required: true, maxLength: 40 },
    {
      name: 'type',
      label: 'Type',
      type: 'relationship',
      relationTo: 'types-cours',
      required: true,
      admin: { description: 'Le bouton + ajoute un type qui n’existe pas encore.' },
    },
    {
      type: 'row',
      fields: [
        champJourDeSemaine({ name: 'jour', label: 'Jour', admin: { width: '34%' } }),
        champHeure({ name: 'debut', label: 'Début', admin: { width: '33%' } }),
        champHeure(
          { name: 'fin', label: 'Fin', admin: { width: '33%', placeholder: '19h30' } },
          (fin, voisins) => {
            const debut = heureVoisine(voisins, 'debut')
            // Minuit est la fin de la journée, pas son début.
            return !debut || (minutes(fin) || MINUIT) > minutes(debut)
              ? true
              : 'Le cours doit finir après le début.'
          },
        ),
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'coach',
          label: 'Coach',
          type: 'relationship',
          relationTo: 'coachs',
          admin: { width: '50%', allowCreate: false, allowEdit: false },
        },
        {
          name: 'niveau',
          label: 'Niveau',
          type: 'select',
          required: true,
          defaultValue: 'tous',
          options: [
            { value: 'tous', label: 'Tous niveaux' },
            { value: 'debutant', label: 'Débutant' },
            { value: 'intermediaire', label: 'Intermédiaire' },
            { value: 'confirme', label: 'Confirmé' },
          ],
          admin: { width: '50%' },
        },
      ],
    },
    { name: 'description', label: 'Description', type: 'textarea', maxLength: 300 },
    // Place dans la semaine, en minutes depuis lundi minuit : « lundi » passe ainsi avant « dimanche ».
    { name: 'rang', type: 'number', index: true, admin: { hidden: true } },
  ],
}

export const Fermetures: CollectionConfig = {
  slug: 'fermetures',
  typescript: { interface: 'Fermeture' },
  labels: { singular: 'Fermeture', plural: 'Fermetures exceptionnelles' },
  defaultSort: '-debut',
  versions: { maxPerDoc: 20 },
  admin: {
    useAsTitle: 'motif',
    defaultColumns: ['motif', 'debut', 'fin'],
    group: 'Planning',
    description:
      'Affichées sur le planning. Personne ne peut réserver un essai un jour de fermeture.',
  },
  access: { read: () => true, create: equipe, update: equipe, delete: equipe },
  fields: [
    {
      name: 'motif',
      label: 'Motif',
      type: 'text',
      required: true,
      maxLength: 80,
      admin: { description: 'Visible par tous. Exemple : « Jour de l’An ».' },
    },
    {
      type: 'row',
      fields: [
        champJour({
          name: 'debut',
          label: 'Premier jour fermé',
          required: true,
          admin: { width: '50%' },
        }),
        champDernierJour(
          {
            name: 'fin',
            label: 'Dernier jour fermé',
            admin: { width: '50%', description: 'Vide si le club ferme un seul jour.' },
          },
          'debut',
        ),
      ],
    },
  ],
}
