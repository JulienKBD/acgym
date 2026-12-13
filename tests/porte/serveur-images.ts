import { lireAdresse } from '@/images/adresses'
import { servirImage } from '@/images/servir'

/** Worker de test : le vrai code de redimensionnement, sans Next.js autour. */
export default {
  async fetch(requete: Request, env: Cloudflare.Env): Promise<Response> {
    const [, , largeur, version, fichier] = new URL(requete.url).pathname.split('/')
    const demande = lireAdresse({ largeur, version, fichier })
    const reponse = await servirImage(demande, env)
    if (reponse.status !== 200) return reponse

    const octets = await reponse.arrayBuffer()
    const { format, width } = (await env.IMAGES.info(new Blob([octets]).stream())) as {
      format: string
      width: number
    }
    const entetes = new Headers(reponse.headers)
    entetes.set('Test-Format', format)
    entetes.set('Test-Largeur', String(width))
    return new Response(octets, { headers: entetes })
  },
}
