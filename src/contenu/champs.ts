import type {
  ArrayField,
  CheckboxField,
  CollectionConfig,
  DateField,
  GlobalConfig,
  SelectField,
  TextField,
  UploadField,
} from 'payload'
import { JOURS, lireHeure } from '../lib/temps'
import { afficherTelephone, lireTelephone } from '../lib/telephone'
import { enAdresse } from '../lib/texte'

const HISTORIQUE = 20

/** Ce que voit le visiteur : brouillon, aperçu et historique. */
export const collectionPubliee = {
  versions: { drafts: true, maxPerDoc: HISTORIQUE },
} satisfies Partial<CollectionConfig>

export const reglagePublie = {
  versions: { drafts: true, max: HISTORIQUE },
} satisfies Partial<GlobalConfig>

type Champ<Type extends { admin?: object }> = {
  name: string
  label: string
  required?: boolean
  index?: boolean
  admin?: Type['admin']
}

/** Les autres champs de la même ligne, tels que la personne vient de les remplir. */
type Voisins = Record<string, unknown>

/** Des lignes à ajouter, trier et supprimer. Repliées, elles affichent leur contenu. */
export const champListe = (champ: Omit<ArrayField, 'type'>): ArrayField => ({
  ...champ,
  type: 'array',
  admin: {
    ...champ.admin,
    components: { RowLabel: '/contenu/ecrans/NomDeLigne#NomDeLigne' },
  },
})

/** Une case, décochée au départ. */
export const champCase = (champ: Omit<CheckboxField, 'type'>): CheckboxField => ({
  ...champ,
  type: 'checkbox',
  defaultValue: false,
})

/** Une date sans heure. Payload la range à midi UTC : ses dix premiers caractères donnent le jour. */
export const champJour = (champ: Champ<DateField> & Partial<DateField>): DateField => ({
  ...champ,
  type: 'date',
  admin: { ...champ.admin, date: { pickerAppearance: 'dayOnly', displayFormat: 'dd/MM/yyyy' } },
})

/** Dernier jour d'une période, facultatif : jamais avant le premier. */
export const champDernierJour = (champ: Champ<DateField>, premier: string): DateField => ({
  ...champJour(champ),
  validate: (valeur, { siblingData }) => {
    const debut = (siblingData as Voisins)[premier]
    return valeur && debut && new Date(valeur) < new Date(String(debut))
      ? 'Le dernier jour est avant le premier.'
      : true
  },
})

/** Une heure, écrite comme on la dit : « 18h30 » est rangée « 18:30 ». */
export const champHeure = (
  champ: Champ<TextField>,
  verifier: (heure: string, voisins: Voisins) => string | true = () => true,
): TextField => ({
  ...champ,
  type: 'text',
  required: true,
  admin: { placeholder: '18h30', ...champ.admin },
  validate: (valeur: string | null | undefined, { siblingData }: { siblingData: unknown }) => {
    const heure = lireHeure(valeur ?? '')
    return heure ? verifier(heure, siblingData as Voisins) : 'Écris une heure, comme 18h30.'
  },
  hooks: { beforeValidate: [({ value }) => lireHeure(String(value ?? '')) ?? value] },
})

export const heureVoisine = (voisins: Voisins, nom: string) => lireHeure(String(voisins[nom] ?? ''))

export const champJours = (champ: Champ<SelectField>): SelectField => ({
  ...champ,
  type: 'select',
  hasMany: true,
  required: true,
  options: OPTIONS_JOURS,
})

/** Rangé comme on le lit, « 0692 12 34 56 », quelle que soit la façon de l'écrire. */
export const champTelephone = (champ: Champ<TextField>): TextField => ({
  ...champ,
  type: 'text',
  validate: (valeur: string | null | undefined) =>
    (!valeur && !champ.required) || lireTelephone(valeur ?? '')
      ? true
      : 'Ce numéro ne ressemble pas à un téléphone. Exemple : 0692 12 34 56.',
  hooks: {
    beforeValidate: [
      ({ value }) => {
        const numero = lireTelephone(String(value ?? ''))
        return numero ? afficherTelephone(numero) : value
      },
    ],
  },
})

type ChampPhoto = Extract<UploadField, { relationTo: string }>

export const champPhoto = (champ: Champ<ChampPhoto>): ChampPhoto => ({
  ...champ,
  type: 'upload',
  relationTo: 'medias',
})

/** Lien vers un site extérieur : https obligatoire. */
export const champLien = (champ: Champ<TextField>): TextField => ({
  ...champ,
  type: 'text',
  validate: (valeur: string | null | undefined) =>
    !valeur || /^https:\/\/\S+\.\S+$/.test(valeur)
      ? true
      : 'Copie l’adresse complète, qui commence par https://',
})

/** Adresse de la page, déduite du titre à la création. Elle ne change plus ensuite toute seule. */
export const champAdresse = (depuis: string): TextField => ({
  name: 'slug',
  label: 'Adresse de la page',
  type: 'text',
  unique: true,
  index: true,
  admin: {
    position: 'sidebar',
    description: 'Remplie toute seule à partir du titre. Une fois publiée, mieux vaut la garder.',
  },
  hooks: {
    beforeValidate: [
      ({ value, data, originalDoc }) =>
        enAdresse(String(value || originalDoc?.slug || data?.[depuis] || '')) || undefined,
    ],
  },
})

const OPTIONS_JOURS = JOURS.map((jour) => ({
  value: jour,
  label: jour.charAt(0).toUpperCase() + jour.slice(1),
}))

/** Les sept jours, à choisir dans une liste. */
export const champJourDeSemaine = (champ: Champ<SelectField>): SelectField => ({
  ...champ,
  type: 'select',
  required: true,
  options: OPTIONS_JOURS,
})
