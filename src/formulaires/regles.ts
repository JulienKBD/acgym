import * as z from 'zod/mini'

/** Repris dans les emails : pas de quoi y glisser un lien. */
export const prenom = z
  .string('Écris ton prénom.')
  .check(
    z.trim(),
    z.minLength(1, 'Écris ton prénom.'),
    z.maxLength(50, 'Ce prénom est trop long.'),
    z.regex(/^[\p{L}\p{M} '’-]*$/u, 'Écris seulement ton prénom.'),
  )

/** Un champ laissé vide dans un formulaire vaut « '' ». */
export const facultatif = <Schema extends z.ZodMiniType>(schema: Schema) =>
  z.pipe(
    z.transform((valeur: unknown) => (valeur === '' ? undefined : valeur)),
    z.optional(schema),
  )

/** Un message par champ, à afficher dessous. */
export type Erreurs<Champ extends string = string> = Partial<Record<Champ, string>>

export type Lecture<Saisie> =
  { ok: true; saisie: Saisie } | { ok: false; erreurs: Erreurs<keyof Saisie & string> }

export function lire<Schema extends z.ZodMiniType>(
  forme: Schema,
  brut: unknown,
): Lecture<z.infer<Schema>> {
  const { success, data, error } = forme.safeParse(brut)
  if (success) return { ok: true, saisie: data }
  const erreurs: Record<string, string> = {}
  for (const { path, message } of error.issues) {
    if (path[0] !== undefined) erreurs[String(path[0])] ??= message
  }
  return { ok: false, erreurs: erreurs as Erreurs<keyof z.infer<Schema> & string> }
}
