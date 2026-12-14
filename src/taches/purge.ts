import type { Payload } from 'payload'

const ANS = 3

/**
 * Trois ans après le dernier contact, la loi demande d'oublier la personne. Toute modification de la
 * fiche par l'équipe compte comme un contact.
 */
export async function effacerLesAnciennesDemandes(
  payload: Payload,
  maintenant: Date,
): Promise<number> {
  const limite = new Date(maintenant)
  limite.setUTCFullYear(limite.getUTCFullYear() - ANS)
  const avant = { less_than: limite.toISOString() }
  const { docs, errors } = await payload.delete({
    collection: 'demandes-essai',
    where: { updatedAt: avant, creneau: avant },
  })
  if (errors.length) throw new Error(`${errors.length} fiche(s) non effacée(s)`)
  return docs.length
}
