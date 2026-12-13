import type { CollectionConfig } from 'payload'
import { direction, equipe } from '../acces'
import { champTelephone } from '../champs'

export const OBJECTIFS = [
  { value: 'perte-de-poids', label: 'Perdre du poids' },
  { value: 'tonification', label: 'Me tonifier' },
  { value: 'prise-de-muscle', label: 'Prendre du muscle' },
  { value: 'competition', label: 'Préparer une compétition' },
  { value: 'forme', label: 'Garder la forme' },
] as const

/** Données personnelles : jamais lisibles par un visiteur (cahier des charges, sections 6 et 7). */
export const DemandesEssai: CollectionConfig = {
  slug: 'demandes-essai',
  typescript: { interface: 'DemandeEssai' },
  labels: { singular: 'Réservation', plural: 'Séances d’essai réservées' },
  defaultSort: '-creneau',
  admin: {
    useAsTitle: 'prenom',
    defaultColumns: ['prenom', 'creneau', 'telephone', 'objectif', 'statut'],
    group: 'Séances d’essai',
    description: 'Annuler une réservation libère son créneau sur le site.',
  },
  access: { read: equipe, create: equipe, update: equipe, delete: direction },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'prenom',
          label: 'Prénom',
          type: 'text',
          required: true,
          maxLength: 50,
          admin: { width: '50%' },
        },
        champTelephone({
          name: 'telephone',
          label: 'Téléphone',
          required: true,
          index: true,
          admin: {
            width: '50%',
            components: { Cell: '/contenu/ecrans/Cellules#CelluleTelephone' },
          },
        }),
      ],
    },
    { name: 'email', label: 'Email', type: 'email' },
    {
      name: 'creneau',
      label: 'Jour et heure',
      type: 'date',
      required: true,
      index: true,
      admin: {
        date: {
          pickerAppearance: 'dayAndTime',
          displayFormat: 'dd/MM/yyyy HH:mm',
          timeFormat: 'HH:mm',
          timeIntervals: 30,
        },
      },
    },
    { name: 'objectif', label: 'Objectif', type: 'select', options: [...OBJECTIFS] },
    {
      name: 'statut',
      label: 'Où en est cette personne ?',
      type: 'select',
      required: true,
      index: true,
      defaultValue: 'reserve',
      options: [
        { value: 'reserve', label: 'Réservé' },
        { value: 'venu', label: 'Venu' },
        { value: 'inscrit', label: 'Inscrit au club' },
        { value: 'pas-venu', label: 'Pas venu' },
        { value: 'annule', label: 'Annulé' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'notes',
      label: 'Notes de l’équipe',
      type: 'textarea',
      admin: {
        position: 'sidebar',
        description: 'Reste entre nous. N’y écris rien que la personne ne pourrait lire.',
      },
    },
    {
      name: 'consentement',
      label: 'Accord donné le',
      type: 'date',
      access: { update: () => false },
      admin: {
        position: 'sidebar',
        readOnly: true,
        date: { displayFormat: 'dd/MM/yyyy HH:mm' },
        description: 'Date à laquelle la personne a accepté l’usage de ses coordonnées.',
      },
    },
  ],
}
