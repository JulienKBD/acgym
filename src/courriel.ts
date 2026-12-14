import type { EmailAdapter, SendEmailOptions } from 'payload'

const ATTENTE = 5_000

/**
 * Envoie les emails de Payload par Resend, d'un simple appel HTTP.
 *
 * Sans `RESEND_API_KEY`, rien ne part : c'est le cas en local. Le journal ne cite jamais la personne.
 */
export const courriels: EmailAdapter<void> = () => {
  const { EMAIL_EXPEDITEUR = '' } = process.env
  return {
    name: 'resend',
    defaultFromName: 'AC GYM',
    defaultFromAddress: EMAIL_EXPEDITEUR,
    sendEmail: async ({ to, replyTo, subject, html, text }) => {
      const { RESEND_API_KEY, RESEND_URL, EMAIL_EXPEDITEUR } = process.env
      if (!RESEND_API_KEY || !EMAIL_EXPEDITEUR) {
        console.warn(
          JSON.stringify({ level: 'warn', msg: 'Email non envoyé : Resend n’est pas configuré' }),
        )
        return
      }
      // `RESEND_URL` : le faux service d'email des tests.
      const reponse = await fetch(`${RESEND_URL || 'https://api.resend.com'}/emails`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: `AC GYM <${EMAIL_EXPEDITEUR}>`,
          to: adresses(to),
          ...(typeof replyTo === 'string' ? { reply_to: replyTo } : {}),
          subject,
          html,
          text,
        }),
        signal: AbortSignal.timeout(ATTENTE),
      })
      if (!reponse.ok) throw new Error(`Resend répond ${reponse.status}`)
    },
  }
}

const adresses = (to: SendEmailOptions['to']) =>
  [to ?? []].flat().map((une) => (typeof une === 'string' ? une : une.address))
