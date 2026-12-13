/**
 * Adresses des photos : /images/<largeur>/<version>/<fichier>.<format>
 *
 * Liste fermée de largeurs et de formats, et version liée au contenu du fichier : une adresse
 * inventée ne déclenche aucune transformation, et une photo remplacée change d'adresse.
 */
export const LARGEURS = [320, 480, 640, 828, 1080, 1440, 1920] as const
/** Au-delà de 1 200 px, Cloudflare renvoie du WebP quand on lui demande de l'AVIF. */
export const LARGEUR_MAX_AVIF = 1080

export type Largeur = (typeof LARGEURS)[number]
export type Format = 'avif' | 'webp'
export type DemandeImage = { largeur: Largeur; version: string; fichier: string; format: Format }

const VERSION = /^[0-9a-f]{12}$/
const FICHIER = /^([a-z0-9][a-z0-9-]*\.(?:jpe?g|png|webp|avif))\.(avif|webp)$/

export const adresseImage = (
  { filename, version }: { filename: string; version: string },
  largeur: Largeur,
  format: Format,
) => `/images/${largeur}/${version}/${filename}.${format}`

export function lireAdresse(segments: {
  largeur?: string
  version?: string
  fichier?: string
}): DemandeImage | null {
  const largeur = LARGEURS.find((permise) => String(permise) === segments.largeur)
  const [, fichier, format] = FICHIER.exec(segments.fichier ?? '') ?? []
  const version = segments.version ?? ''

  if (!largeur || !fichier || !VERSION.test(version)) return null
  if (format === 'avif' && largeur > LARGEUR_MAX_AVIF) return null
  return { largeur, version, fichier, format: format as Format }
}

/** « Salle Été (1).JPG » → « salle-ete-1.jpg » : lisible par Google, sans surprise dans une adresse. */
export function nomPropre(nom: string): string {
  const simple = nom
    .toLowerCase()
    .replaceAll('œ', 'oe')
    .replaceAll('æ', 'ae')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
  const [, base = simple, extension = ''] = /^(.*)(\.[a-z0-9]+)$/.exec(simple) ?? []
  const propre = base
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 80)
    .replace(/^-+|-+$/g, '')
  return (propre || 'photo') + extension
}
