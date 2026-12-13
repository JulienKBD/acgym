import type { DemandeImage, Format } from './adresses'

const QUALITE: Record<Format, number> = { avif: 55, webp: 75 }

const dossierDesTailles = (fichier: string) => `tailles/${fichier}/`

/** Étiquette de cache d'une photo, pour l'effacer aussi chez Cloudflare quand le club la retire. */
export const etiquetteDePhoto = (version: string) => `photo-${version}`

/**
 * Sert une photo à la taille demandée. La première fois, Cloudflare Images la réduit et on range le
 * résultat dans R2. Les fois suivantes, elle est relue telle quelle.
 */
export async function servirImage(
  demande: DemandeImage | null,
  { R2, IMAGES }: { R2: R2Bucket; IMAGES: ImagesBinding },
): Promise<Response> {
  if (!demande) return introuvable()
  const { largeur, version, fichier, format } = demande
  const cle = `${dossierDesTailles(fichier)}${version}/${largeur}.${format}`
  const contentType = `image/${format}` as const

  const envoyer = (corps: BodyInit) =>
    new Response(corps, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Cache-Tag': etiquetteDePhoto(version),
      },
    })

  const dejaPrete = await R2.get(cle)
  if (dejaPrete) return envoyer(dejaPrete.body)

  // L'empreinte calculée par R2 prouve que cette version existe : une version inventée s'arrête ici.
  const original = await R2.get(fichier)
  if (!original?.etag.startsWith(version)) {
    await original?.body.cancel()
    return introuvable()
  }

  const reduite = await IMAGES.input(original.body)
    .transform({ width: largeur, fit: 'scale-down' })
    .output({ format: contentType, quality: QUALITE[format] })
  const octets = await reduite.response().arrayBuffer()
  await R2.put(cle, octets, { httpMetadata: { contentType } })
  return envoyer(octets)
}

/** Efface toutes les tailles d'une photo remplacée ou supprimée. */
export async function effacerTailles(R2: R2Bucket, fichier: string): Promise<void> {
  const { objects } = await R2.list({ prefix: dossierDesTailles(fichier) })
  if (objects.length) await R2.delete(objects.map(({ key }) => key))
}

const introuvable = () => new Response('Image introuvable', { status: 404 })
