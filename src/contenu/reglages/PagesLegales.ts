import type { GlobalConfig, TextField } from 'payload'
import { direction, masqueSauf } from '../acces'
import { apercuDe } from '../ecrans/presentation'

const obligatoire = (name: string, label: string, exemple: string): TextField => ({
  name,
  label,
  type: 'text',
  maxLength: 150,
  admin: { description: `Obligatoire par la loi. ${exemple}` },
})

/** Rien n'est inventé : une ligne vide n'apparaît pas sur le site. */
export const PagesLegales: GlobalConfig = {
  slug: 'pages-legales',
  typescript: { interface: 'PagesLegales' },
  label: 'Mentions légales',
  versions: { max: 20 },
  admin: {
    group: 'Réglages',
    preview: () => apercuDe('/mentions-legales'),
    hidden: masqueSauf('admin', 'gerant'),
    description: 'Tout est sur l’extrait Kbis ou l’avis de situation INSEE du club.',
  },
  access: { read: () => true, update: direction },
  fields: [
    obligatoire('raisonSociale', 'Nom de l’entreprise', 'Le nom officiel, pas « AC GYM ».'),
    obligatoire('formeJuridique', 'Forme et capital', 'Exemple : « SARL au capital de 5 000 € ».'),
    obligatoire('siege', 'Adresse du siège', 'Elle peut être différente de celle de la salle.'),
    obligatoire('siret', 'SIRET', '14 chiffres.'),
    obligatoire('registre', 'Immatriculation', 'Exemple : « RCS Saint-Pierre 123 456 789 ».'),
    obligatoire('directeur', 'Directeur de la publication', 'En général, le gérant.'),
    {
      name: 'tva',
      label: 'Numéro de TVA',
      type: 'text',
      maxLength: 30,
      admin: { description: 'Si l’entreprise en a un.' },
    },
    {
      name: 'mediateur',
      label: 'Médiateur de la consommation',
      type: 'textarea',
      maxLength: 300,
      admin: {
        description:
          'Obligatoire pour toute entreprise qui vend à des particuliers : nom, adresse et site du médiateur choisi.',
      },
    },
  ],
}
