import type { CheckboxField, GlobalConfig } from 'payload'
import { direction, masqueSauf, publie } from '../acces'
import { champListe, champPhoto, reglagePublie } from '../champs'
import { apercuDe } from '../ecrans/presentation'

const section = (name: string, label: string): CheckboxField => ({
  name,
  label,
  type: 'checkbox',
  defaultValue: true,
})

export const Accueil: GlobalConfig = {
  slug: 'accueil',
  typescript: { interface: 'Accueil' },
  label: 'Page d’accueil',
  ...reglagePublie,
  admin: {
    group: 'Contenu du site',
    hidden: masqueSauf('admin', 'gerant'),
    preview: () => apercuDe('/'),
  },
  access: { read: publie, update: direction },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Haut de page',
          fields: [
            { name: 'titre', label: 'Titre', type: 'text', required: true, maxLength: 45 },
            {
              name: 'titreAccent',
              label: 'Suite du titre, en couleur',
              type: 'text',
              maxLength: 25,
            },
            {
              name: 'sousTitre',
              label: 'Sous le titre',
              type: 'textarea',
              maxLength: 110,
              admin: {
                description:
                  'Une phrase courte. Plus longue, elle pousserait le bouton d’essai hors de l’écran d’un téléphone.',
              },
            },
            champPhoto({
              name: 'photo',
              label: 'Grande photo',
              admin: { description: 'Affichée en noir et blanc, derrière le titre.' },
            }),
            champListe({
              name: 'chiffres',
              label: 'Chiffres clés',
              labels: { singular: 'Chiffre', plural: 'Chiffres' },
              maxRows: 4,
              admin: {
                description: 'La note Google s’ajoute toute seule quand elle est renseignée.',
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'valeur',
                      label: 'Chiffre',
                      type: 'text',
                      required: true,
                      maxLength: 10,
                      admin: { width: '30%', placeholder: '600 m²' },
                    },
                    {
                      name: 'libelle',
                      label: 'Ce qu’il veut dire',
                      type: 'text',
                      required: true,
                      maxLength: 40,
                      admin: { width: '70%', placeholder: 'd’espace pour t’entraîner' },
                    },
                  ],
                },
              ],
            }),
          ],
        },
        {
          label: 'Objectifs',
          fields: [
            champListe({
              name: 'objectifs',
              label: 'Ton objectif',
              labels: { singular: 'Objectif', plural: 'Objectifs' },
              maxRows: 4,
              fields: [
                { name: 'titre', label: 'Titre', type: 'text', required: true, maxLength: 30 },
                {
                  name: 'texte',
                  label: 'Texte',
                  type: 'textarea',
                  required: true,
                  maxLength: 160,
                },
              ],
            }),
          ],
        },
        {
          label: 'Comment ça marche',
          fields: [
            champListe({
              name: 'etapes',
              label: 'Étapes',
              labels: { singular: 'Étape', plural: 'Étapes' },
              maxRows: 3,
              fields: [
                { name: 'titre', label: 'Titre', type: 'text', required: true, maxLength: 30 },
                {
                  name: 'texte',
                  label: 'Texte',
                  type: 'textarea',
                  required: true,
                  maxLength: 160,
                },
              ],
            }),
          ],
        },
        {
          label: 'Parties affichées',
          description:
            'Décoche une partie pour la cacher. Une partie sans contenu est cachée toute seule.',
          fields: [
            {
              name: 'sections',
              label: false,
              type: 'group',
              fields: [
                section('chiffres', 'Chiffres clés'),
                section('objectifs', 'Ton objectif'),
                section('zones', 'Les zones de la salle'),
                section('etapes', 'Comment ça marche'),
                section('avis', 'Avis des membres'),
                section('formules', 'Aperçu des formules'),
                section('equipe', 'L’équipe'),
                section('faq', 'Questions fréquentes'),
              ],
            },
          ],
        },
      ],
    },
  ],
}
