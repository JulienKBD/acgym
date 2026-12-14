import * as z from 'zod/mini'
import { facultatif, lire, prenom, type Lecture } from '../formulaires/regles'
import { afficherTelephone, lireTelephone } from '../lib/telephone'
import { OBJECTIFS, type Objectif } from './objectifs'

/** Les mêmes règles dans le navigateur et sur le serveur, avec les mêmes messages. */
const forme = z.object({
  prenom,
  telephone: z.pipe(
    z
      .string('Écris ton numéro de téléphone.')
      .check(
        z.refine(
          (numero) => lireTelephone(numero) !== null,
          'Ce numéro ne ressemble pas à un téléphone. Exemple : 0692 12 34 56.',
        ),
      ),
    z.transform((numero: string) => afficherTelephone(lireTelephone(numero)!)),
  ),
  email: facultatif(z.email('Cette adresse email est incomplète.')),
  /** Jour et heure au club : « 2026-12-15T09:00 ». */
  creneau: z
    .string('Choisis un créneau.')
    .check(z.regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/, 'Choisis un créneau.')),
  objectif: facultatif(
    z.enum(
      OBJECTIFS.map(({ value }) => value) as [Objectif, ...Objectif[]],
      'Choisis un objectif de la liste.',
    ),
  ),
  consentement: z.literal(true, 'Coche la case pour que le club puisse garder ta réservation.'),
})

export type Saisie = z.infer<typeof forme>

export const lireSaisie = (brut: unknown): Lecture<Saisie> => lire(forme, brut)
