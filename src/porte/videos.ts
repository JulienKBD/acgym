import { etiquetteDeFichier } from './entetes'

/** Adresses des vidéos : /videos/<version>/<fichier>.mp4, la version étant liée au contenu. */
const ADRESSE = /^\/videos\/([0-9a-f]{12})\/([a-z0-9][a-z0-9-]*\.mp4)$/

/** Donne la vidéo, ou le morceau demandé : sans morceaux, Safari refuse de la lire. */
export async function servirVideo(requete: Request, url: URL, R2: R2Bucket): Promise<Response> {
  const [, version, fichier] = ADRESSE.exec(url.pathname) ?? []
  const infos = fichier ? await R2.head(fichier) : null
  if (!fichier || !version || !infos?.etag.startsWith(version)) {
    return new Response('Vidéo introuvable', { status: 404 })
  }

  const { size } = infos
  const entetes = {
    'Content-Type': 'video/mp4',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Cache-Tag': etiquetteDeFichier(version),
  }
  const morceau = lireMorceau(requete.headers.get('Range'), size)
  if (morceau === 'impossible') {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } })
  }
  if (requete.method === 'HEAD') return new Response(null, { headers: entetes })

  const objet = await R2.get(fichier, morceau && { range: morceau })
  if (!objet) return new Response('Vidéo introuvable', { status: 404 })
  if (!morceau) return new Response(objet.body, { headers: entetes })

  const { offset, length } = morceau
  return new Response(objet.body, {
    status: 206,
    headers: { ...entetes, 'Content-Range': `bytes ${offset}-${offset + length - 1}/${size}` },
  })
}

/** « bytes=0-99 », « bytes=100- » ou « bytes=-100 ». Toute autre écriture vaut la vidéo entière. */
function lireMorceau(
  demande: string | null,
  taille: number,
): { offset: number; length: number } | 'impossible' | undefined {
  const [, debut = '', fin = ''] = /^bytes=(\d*)-(\d*)$/.exec(demande ?? '') ?? []
  if (!debut && !fin) return undefined
  const offset = debut ? Number(debut) : Math.max(0, taille - Number(fin))
  const dernier = debut && fin ? Math.min(Number(fin), taille - 1) : taille - 1
  return offset > dernier ? 'impossible' : { offset, length: dernier - offset + 1 }
}
