import type { Payload, Where } from 'payload'

const ilYA = (ans: number, maintenant: Date) => {
  const limite = new Date(maintenant)
  limite.setUTCFullYear(limite.getUTCFullYear() - ans)
  return { less_than: limite.toISOString() }
}

/**
 * Trois ans après le dernier contact, la loi demande d'oublier la personne. Toute modification de la
 * fiche par l'équipe compte comme un contact.
 */
export function effacerLesAnciennesDemandes(payload: Payload, maintenant: Date): Promise<number> {
  const avant = ilYA(3, maintenant)
  return effacer(payload, 'demandes-essai', { updatedAt: avant, creneau: avant })
}

/** Une question posée au club ne sert plus à rien un an après. */
export const effacerLesAnciensMessages = (payload: Payload, maintenant: Date): Promise<number> =>
  effacer(payload, 'messages', { updatedAt: ilYA(1, maintenant) })

async function effacer(
  payload: Payload,
  collection: 'demandes-essai' | 'messages',
  where: Where,
): Promise<number> {
  const { docs, errors } = await payload.delete({ collection, where })
  if (errors.length) throw new Error(`${errors.length} fiche(s) non effacée(s)`)
  return docs.length
}
