import type { GlobalConfig, NumberFieldSingleValidation } from 'payload'
import { number } from 'payload/shared'
import { direction, masqueSauf, publie } from '../acces'
import {
  champHeure,
  champJours,
  champLien,
  champListe,
  champTelephone,
  reglagePublie,
} from '../champs'
import { apercuDe } from '../ecrans/presentation'

const uneDecimale: NumberFieldSingleValidation = (valeur, options) =>
  typeof valeur === 'number' && Math.abs(valeur * 10 - Math.round(valeur * 10)) > 1e-6
    ? 'Un seul chiffre après la virgule, comme sur Google.'
    : number(valeur, options)

export const InfosClub: GlobalConfig = {
  slug: 'infos-club',
  typescript: { interface: 'InfosClub' },
  label: 'Coordonnées et horaires',
  ...reglagePublie,
  admin: {
    group: 'Contenu du site',
    hidden: masqueSauf('admin', 'gerant'),
    preview: () => apercuDe('/'),
  },
  access: { read: publie, update: direction },
  fields: [
    { name: 'rue', label: 'Numéro et rue', type: 'text', required: true },
    {
      type: 'row',
      fields: [
        {
          name: 'codePostal',
          label: 'Code postal',
          type: 'text',
          required: true,
          admin: { width: '30%' },
        },
        { name: 'ville', label: 'Ville', type: 'text', required: true, admin: { width: '70%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        champTelephone({
          name: 'telephone',
          label: 'Téléphone',
          required: true,
          admin: { width: '50%' },
        }),
        { name: 'email', label: 'Email', type: 'email', admin: { width: '50%' } },
      ],
    },
    champListe({
      name: 'horaires',
      label: 'Horaires d’ouverture',
      labels: { singular: 'Horaire', plural: 'Horaires' },
      minRows: 1,
      required: true,
      admin: { description: 'Une ligne suffit si tous les jours ont les mêmes horaires.' },
      fields: [
        champJours({ name: 'jours', label: 'Jours' }),
        {
          type: 'row',
          fields: [
            champHeure({
              name: 'ouverture',
              label: 'Ouvre à',
              admin: { width: '50%', placeholder: '4h' },
            }),
            champHeure({
              name: 'fermeture',
              label: 'Ferme à',
              admin: { width: '50%', placeholder: 'minuit s’écrit 24h' },
            }),
          ],
        },
      ],
    }),
    {
      label: 'Note Google',
      type: 'collapsible',
      admin: {
        description:
          'Recopie ce qu’affiche ta fiche Google. Tant que c’est vide, rien ne s’affiche sur le site.',
      },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'noteGoogle',
              label: 'Note sur 5',
              type: 'number',
              min: 1,
              max: 5,
              validate: uneDecimale,
              admin: { step: 0.1, width: '50%' },
            },
            {
              name: 'nombreAvis',
              label: 'Nombre d’avis',
              type: 'number',
              min: 1,
              admin: { step: 1, width: '50%' },
            },
          ],
        },
        champLien({ name: 'lienAvis', label: 'Lien vers les avis Google' }),
      ],
    },
    {
      label: 'Réseaux sociaux',
      type: 'collapsible',
      fields: [
        champLien({ name: 'facebook', label: 'Page Facebook' }),
        champLien({ name: 'instagram', label: 'Compte Instagram' }),
      ],
    },
    {
      label: 'Venir au club',
      type: 'collapsible',
      fields: [
        champLien({
          name: 'itineraire',
          label: 'Lien d’itinéraire',
          admin: { description: 'Dans Google Maps : bouton Partager, puis Copier le lien.' },
        }),
        {
          type: 'row',
          fields: [
            {
              name: 'latitude',
              label: 'Latitude',
              type: 'number',
              min: -90,
              max: 90,
              admin: { step: 0.000001, width: '50%' },
            },
            {
              name: 'longitude',
              label: 'Longitude',
              type: 'number',
              min: -180,
              max: 180,
              admin: { step: 0.000001, width: '50%' },
            },
          ],
        },
      ],
    },
  ],
}
