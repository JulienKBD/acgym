import type { Payload } from 'payload'

export type Ligne = string | { lien: string; texte: string }
export type Courriel = { to: string; replyTo?: string; subject: string; lignes: Ligne[] }

/** N'échoue jamais : ce que la personne a envoyé est déjà rangé dans l'admin. */
export async function envoyer(payload: Payload, { lignes, ...enTetes }: Courriel): Promise<void> {
  try {
    await payload.sendEmail({ ...enTetes, ...mettreEnPage(lignes) })
  } catch (erreur) {
    signalerEmailPerdu(erreur)
  }
}

export const signalerEmailPerdu = (erreur: unknown) =>
  console.error(JSON.stringify({ level: 'error', msg: `Email non envoyé : ${String(erreur)}` }))

const ENTITES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}
const echapper = (texte: string) =>
  texte.replace(/[&<>"']/g, (signe) => ENTITES[signe]!).replaceAll('\n', '<br>')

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
