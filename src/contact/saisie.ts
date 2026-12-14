import * as z from 'zod/mini'
import { lire, prenom, type Lecture } from '../formulaires/regles'
import { afficherTelephone, lireTelephone } from '../lib/telephone'

const OU_REPONDRE = 'Écris une adresse email complète, ou un numéro comme 0692 12 34 56.'

const enNumero = (valeur: string) => {
  const numero = lireTelephone(valeur)
  return numero ? afficherTelephone(numero) : valeur
}

const forme = z.object({
  prenom,
  /** Un email ou un téléphone, au choix de la personne. */
  reponse: z.pipe(
    z.pipe(z.string(OU_REPONDRE).check(z.trim()), z.transform(enNumero)),
    z
      .string()
      .check(
        z.refine(
          (valeur) => lireTelephone(valeur) !== null || z.email().safeParse(valeur).success,
          OU_REPONDRE,
        ),
      ),
  ),
  message: z
    .string('Écris ton message.')
    .check(
      z.trim(),
      z.minLength(1, 'Écris ton message.'),
      z.maxLength(2000, 'Ton message est trop long : 2 000 signes au plus.'),
    ),
})

export type SaisieContact = z.infer<typeof forme>

export const lireMessage = (brut: unknown): Lecture<SaisieContact> => lire(forme, brut)
