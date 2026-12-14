import type { Payload } from 'payload'
import {
  afficherHeure,
  direLeJour,
  jourReunion,
  minutesEnHeure,
  minutesReunion,
} from '../lib/temps'
import type { DemandeEssai } from '../payload-types'
import { adresseDuClub, lienItineraire } from '../site/navigation'
import { OBJECTIFS } from './objectifs'

type Ligne = string | { lien: string; texte: string }
type Courriel = { to: string; subject: string; lignes: Ligne[] }

/** Prévient le club et confirme à la personne. N'échoue jamais : la réservation, elle, est faite. */
export async function prevenir(payload: Payload, reservation: DemandeEssai): Promise<void> {
  try {
    const [club, { aApporter, emailNotification }] = await Promise.all([
      payload.findGlobal({ slug: 'infos-club' }),
      payload.findGlobal({ slug: 'creneaux-essai' }),
    ])
    const { id, prenom, telephone, email, objectif } = reservation
    const quand = direLeCreneau(reservation.creneau)
    const site = process.env.URL_SITE || ''
    const itineraire = lienItineraire(club)

    const pourLeClub: Courriel | null = emailNotification
      ? {
          to: emailNotification,
          subject: `Essai réservé : ${prenom}, ${quand}`,
          lignes: [
            `${prenom} vient essayer la salle ${quand}.`,
            `Téléphone : ${telephone}`,
            ...(email ? [`Email : ${email}`] : []),
            ...OBJECTIFS.filter(({ value }) => value === objectif).map(
              ({ label }) => `Objectif : ${label}`,
            ),
            { lien: `${site}/admin/collections/demandes-essai/${id}`, texte: 'Ouvrir la fiche' },
          ],
        }
      : null
    const pourLaPersonne: Courriel | null = email
      ? {
          to: email,
          subject: `C’est réservé : ${quand}`,
          lignes: [
            `Salut ${prenom}, ta séance d’essai gratuite est réservée ${quand}.`,
            `Adresse : ${adresseDuClub(club) ?? 'AC GYM'}`,
            ...(aApporter?.length ? [`À apporter : ${aApporter.join(', ')}`] : []),
            ...(itineraire ? [{ lien: itineraire, texte: 'Itinéraire' }] : []),
            `Un empêchement ? Appelle-nous au ${club.telephone}, on libère ta place.`,
            'À bientôt, l’équipe AC GYM',
          ],
        }
      : null

    await Promise.all(
      [pourLeClub, pourLaPersonne].map((courriel) => courriel && envoyer(payload, courriel)),
    )
  } catch (erreur) {
    signaler(erreur)
  }
}

async function envoyer(payload: Payload, { to, subject, lignes }: Courriel): Promise<void> {
  try {
    await payload.sendEmail({ to, subject, ...mettreEnPage(lignes) })
  } catch (erreur) {
    signaler(erreur)
  }
}

const signaler = (erreur: unknown) =>
  console.error(JSON.stringify({ level: 'error', msg: `Email non envoyé : ${String(erreur)}` }))

/** « mardi 15 décembre à 9h30 » */
export function direLeCreneau(instant: string): string {
  const date = new Date(instant)
  const heure = afficherHeure(minutesEnHeure(minutesReunion(date)))
  return `${direLeJour(jourReunion(date))} à ${heure}`
}

const ENTITES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}
const echapper = (texte: string) => texte.replace(/[&<>"']/g, (signe) => ENTITES[signe]!)

function mettreEnPage(lignes: Ligne[]): { html: string; text: string } {
  const html = lignes.map((ligne) =>
    typeof ligne === 'string'
      ? `<p>${echapper(ligne)}</p>`
      : `<p><a href="${echapper(ligne.lien)}">${echapper(ligne.texte)}</a></p>`,
  )
  const text = lignes.map((ligne) =>
    typeof ligne === 'string' ? ligne : `${ligne.texte} : ${ligne.lien}`,
  )
  return {
    html: `<div lang="fr" style="font:16px/1.5 sans-serif;color:#0a0a0b">${html.join('')}</div>`,
    text: text.join('\n\n'),
  }
}
