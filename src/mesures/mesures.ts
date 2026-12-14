import { sql } from '@payloadcms/db-d1-sqlite/drizzle'
import type { Payload } from 'payload'
import { ajouterJours, jourDeSemaine, JOURS, jourReunion } from '../lib/temps'
import { EMPLACEMENTS, EVENEMENTS, type Emplacement, type Evenement } from './evenements'

/** Ajoute un au compteur du jour, en une seule instruction : deux clics simultanés comptent tous les deux. */
export async function compter(
  payload: Payload,
  evenement: Evenement,
  emplacement: Emplacement | '',
  instant = new Date(),
): Promise<void> {
  const date = instant.toISOString()
  await payload.db.drizzle.run(sql`
    INSERT INTO mesures (jour, evenement, emplacement, nombre, created_at, updated_at)
    VALUES (${jourReunion(instant)}, ${evenement}, ${emplacement}, 1, ${date}, ${date})
    ON CONFLICT (jour, evenement, emplacement)
    DO UPDATE SET nombre = nombre + 1, updated_at = excluded.updated_at
  `)
}

/** Reçoit un clic. Rien de la personne n'est lu, ni gardé. */
export async function traiterMesure(
  payload: Payload,
  requete: Request,
  instant = new Date(),
): Promise<Response> {
  const clic = lire((await requete.text()).slice(0, 200))
  if (!clic) return new Response(null, { status: 400 })
  await compter(payload, clic.evenement, clic.emplacement, instant)
  return new Response(null, { status: 204 })
}

function lire(texte: string): { evenement: Evenement; emplacement: Emplacement | '' } | null {
  try {
    const { evenement, emplacement = '' } = JSON.parse(texte)
    const connu =
      EVENEMENTS.includes(evenement) &&
      evenement !== 'trial_form_submit' &&
      (emplacement === '' || EMPLACEMENTS.includes(emplacement))
    return connu ? { evenement, emplacement } : null
  } catch {
    return null
  }
}

export type Semaine = { lundi: string; totaux: Partial<Record<Evenement, number>> }

/** Les dernières semaines, la plus récente d'abord. */
export async function semaines(
  payload: Payload,
  instant: Date,
  nombre: number,
): Promise<Semaine[]> {
  const lundi = lundiDe(jourReunion(instant))
  const liste = Array.from({ length: nombre }, (_, rang): Semaine => ({
    lundi: ajouterJours(lundi, -7 * rang),
    totaux: {},
  }))
  const { docs } = await payload.find({
    collection: 'mesures',
    pagination: false,
    where: { jour: { greater_than_equal: liste.at(-1)!.lundi } },
  })
  for (const { jour, evenement, nombre } of docs) {
    const semaine = liste.find(({ lundi }) => lundi === lundiDe(jour))
    if (semaine) semaine.totaux[evenement] = (semaine.totaux[evenement] ?? 0) + nombre
  }
  return liste
}

const lundiDe = (jour: string) => ajouterJours(jour, -JOURS.indexOf(jourDeSemaine(jour)))
