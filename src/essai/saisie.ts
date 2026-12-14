import * as z from 'zod/mini'
import { afficherTelephone, lireTelephone } from '../lib/telephone'
import { OBJECTIFS, type Objectif } from './objectifs'

/** Les mêmes règles dans le navigateur et sur le serveur, avec les mêmes messages. */
const forme = z.object({
  // Repris dans les emails : pas de quoi y glisser un lien.
  prenom: z
    .string('Écris ton prénom.')
    .check(
      z.trim(),
      z.minLength(1, 'Écris ton prénom.'),
      z.maxLength(50, 'Ce prénom est trop long.'),
      z.regex(/^[\p{L}\p{M} '’-]*$/u, 'Écris seulement ton prénom.'),
    ),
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
export type Champ = keyof Saisie
export type Erreurs = Partial<Record<Champ, string>>

export function lireSaisie(
  brut: unknown,
): { ok: true; saisie: Saisie } | { ok: false; erreurs: Erreurs } {
  const { success, data, error } = forme.safeParse(brut)
  if (success) return { ok: true, saisie: data }
  const erreurs: Erreurs = {}
  for (const { path, message } of error.issues) {
    const champ = path[0] as Champ | undefined
    if (champ) erreurs[champ] ??= message
  }
  return { ok: false, erreurs }
}

/** Un champ laissé vide dans un formulaire vaut « '' ». */
function facultatif<Schema extends z.ZodMiniType>(schema: Schema) {
  return z.pipe(
    z.transform((valeur: unknown) => (valeur === '' ? undefined : valeur)),
    z.optional(schema),
  )
}
