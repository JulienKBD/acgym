import type { Payload } from 'payload'
import { envoyer, signalerEmailPerdu, type Courriel } from '../formulaires/courriel'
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
    signalerEmailPerdu(erreur)
  }
}

/** « mardi 15 décembre à 9h30 » */
export function direLeCreneau(instant: string): string {
  const date = new Date(instant)
  const heure = afficherHeure(minutesEnHeure(minutesReunion(date)))
  return `${direLeJour(jourReunion(date))} à ${heure}`
}
