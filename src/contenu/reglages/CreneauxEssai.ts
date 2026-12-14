import type { GlobalConfig } from 'payload'
import { minutes } from '../../lib/temps'
import { direction, equipe, masqueSauf } from '../acces'
import { champHeure, champJours, champListe, heureVoisine } from '../champs'

/** Lu par le site sans passer par l'API publique : l'adresse de notification doit rester privée. */
export const CreneauxEssai: GlobalConfig = {
  slug: 'creneaux-essai',
  typescript: { interface: 'CreneauxEssai' },
  label: 'Créneaux et notifications',
  versions: { max: 20 },
  admin: {
    group: 'Séances d’essai',
    hidden: masqueSauf('admin', 'gerant'),
    description:
      'Pour bloquer un jour précis, ajoute plutôt une fermeture exceptionnelle dans le planning.',
  },
  access: { read: equipe, update: direction },
  fields: [
    champListe({
      name: 'plages',
      label: 'Quand peut-on venir essayer ?',
      labels: { singular: 'Plage', plural: 'Plages' },
      fields: [
        champJours({ name: 'jours', label: 'Jours' }),
        {
          type: 'row',
          fields: [
            champHeure({
              name: 'premier',
              label: 'Première séance à',
              admin: { width: '50%', placeholder: '9h' },
            }),
            champHeure(
              {
                name: 'dernier',
                label: 'Dernière séance à',
                admin: { width: '50%', placeholder: '19h' },
              },
              (dernier, voisins) => {
                const premier = heureVoisine(voisins, 'premier')
                return !premier || minutes(dernier) >= minutes(premier)
                  ? true
                  : 'La dernière séance ne peut pas commencer avant la première.'
              },
            ),
          ],
        },
      ],
    }),
    {
      type: 'row',
      fields: [
        {
          name: 'intervalle',
          label: 'Proposer un départ toutes les (minutes)',
          type: 'number',
          required: true,
          defaultValue: 30,
          min: 10,
          max: 240,
          admin: { width: '50%' },
        },
        {
          name: 'duree',
          label: 'Durée d’une séance (minutes)',
          type: 'number',
          required: true,
          defaultValue: 90,
          min: 15,
          max: 240,
          admin: { width: '50%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'places',
          label: 'Personnes en essai en même temps',
          type: 'number',
          required: true,
          defaultValue: 1,
          min: 1,
          max: 20,
          admin: { width: '50%' },
        },
        {
          name: 'delaiMinimum',
          label: 'Réserver au moins (heures) à l’avance',
          type: 'number',
          required: true,
          defaultValue: 4,
          min: 0,
          max: 168,
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'joursMax',
      label: 'Réserver au plus (jours) à l’avance',
      type: 'number',
      required: true,
      defaultValue: 30,
      min: 1,
      max: 90,
    },
    {
      name: 'aApporter',
      label: 'À apporter',
      type: 'text',
      hasMany: true,
      maxRows: 6,
      admin: { description: 'Rappelé avant et après la réservation.' },
    },
    {
      name: 'emailNotification',
      label: 'Prévenir cette adresse à chaque réservation et à chaque message',
      type: 'email',
      admin: {
        description: 'Jamais affichée sur le site. Vide : tout reste visible dans cet admin.',
      },
    },
  ],
}
