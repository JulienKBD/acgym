import type { Payload } from 'payload'
import { envoyer, signalerEmailPerdu } from '../formulaires/courriel'
import { recevoir } from '../formulaires/recevoir'
import { lireMessage } from './saisie'

export async function traiterMessage(payload: Payload, requete: Request): Promise<Response> {
  const recu = await recevoir(requete, lireMessage)
  if ('refus' in recu) return recu.refus

  const { prenom, reponse, message } = recu.saisie
  const { id } = await payload.create({ collection: 'messages', data: recu.saisie })
  await prevenirLeClub().catch(signalerEmailPerdu)
  return Response.json({}, { status: 201 })

  async function prevenirLeClub() {
    const { emailNotification: to } = await payload.findGlobal({ slug: 'creneaux-essai' })
    if (!to) return
    await envoyer(payload, {
      to,
      ...(reponse.includes('@') ? { replyTo: reponse } : {}),
      subject: `Message de ${prenom}`,
      lignes: [
        message,
        `Répondre à ${prenom} : ${reponse}`,
        {
          lien: `${process.env.URL_SITE || ''}/admin/collections/messages/${id}`,
          texte: 'Ouvrir dans l’admin',
        },
      ],
    })
  }
}
