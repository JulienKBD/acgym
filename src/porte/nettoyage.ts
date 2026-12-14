import { AUDIENCE } from './entetes'

const enBase64 = (octets: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(octets)))

const sha256 = async (texte: string) =>
  enBase64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte)))

/** Ce que les pages publiques ont le droit de charger. Tout autre script est retiré. */
const scriptAutorise = (script: Element) => {
  const source = script.getAttribute('src')
  return source === null
    ? script.getAttribute('type') === 'application/ld+json'
    : source === AUDIENCE ||
        source.startsWith('/js/') ||
        source.startsWith('https://challenges.cloudflare.com/')
}

export type PageNettoyee = { html: string; empreintesDesStyles: string[] }

/**
 * Retire le moteur JavaScript de Next.js d'une page publique (docs/architecture.md, décision 3) et
 * calcule l'empreinte des styles en ligne, pour que la CSP n'autorise que ceux-là.
 */
export async function sansMoteurNext(reponse: Response): Promise<PageNettoyee> {
  const styles: string[] = []
  let style = ''

  const html = await new HTMLRewriter()
    .on('script', {
      element(script) {
        if (!scriptAutorise(script)) script.remove()
      },
    })
    .on('link[as="script"], link[rel="modulepreload"]', {
      element(lien) {
        lien.remove()
      },
    })
    .on('style', {
      element(balise) {
        style = ''
        balise.onEndTag(() => {
          styles.push(style)
        })
      },
      text(morceau) {
        style += morceau.text
      },
    })
    .transform(reponse)
    .text()

  return { html, empreintesDesStyles: await Promise.all(styles.map(sha256)) }
}

/** Empreinte d'un contenu, pour répondre « rien n'a changé » (304) au lieu de le renvoyer. */
export const etiquette = async (contenu: string) =>
  `"${(await sha256(contenu)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')}"`
