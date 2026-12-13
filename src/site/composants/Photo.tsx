import { adresseImage, LARGEUR_MAX_AVIF, LARGEURS, type Format } from '../../images/adresses'
import type { Photo as PhotoDuClub } from '../../payload-types'

const CADRAGES: Record<PhotoDuClub['cadrage'], string> = {
  centre: 'object-center',
  haut: 'object-top',
  bas: 'object-bottom',
  gauche: 'object-left',
  droite: 'object-right',
}

type Props = {
  photo: PhotoDuClub | number | null | undefined
  /** Place occupée à l'écran, pour que le navigateur choisisse le bon fichier (attribut `sizes`). */
  tailles: string
  /** À réserver à la grande photo du haut de page. */
  prioritaire?: boolean
  /** La photo n'apprend rien de plus que le texte voisin : les lecteurs d'écran l'ignorent. */
  decor?: boolean
}

export function estAffichable(
  photo: Props['photo'],
): photo is PhotoDuClub & { filename: string; version: string; width: number; height: number } {
  return Boolean(
    photo &&
    typeof photo === 'object' &&
    photo.filename &&
    photo.version &&
    photo.width &&
    photo.height,
  )
}

export function Photo({ photo, tailles, prioritaire, decor }: Props) {
  if (!estAffichable(photo)) return null
  const { width, height, alt, cadrage } = photo

  const sources = (format: Format) =>
    LARGEURS.filter(
      (largeur, rang) =>
        (rang === 0 || largeur <= width) && (format === 'webp' || largeur <= LARGEUR_MAX_AVIF),
    )
      .map((largeur) => `${adresseImage(photo, largeur, format)} ${largeur}w`)
      .join(', ')

  return (
    <picture>
      <source type="image/avif" srcSet={sources('avif')} sizes={tailles} />
      <source type="image/webp" srcSet={sources('webp')} sizes={tailles} />
      <img
        src={adresseImage(photo, 640, 'webp')}
        alt={decor ? '' : alt}
        width={width}
        height={height}
        className={CADRAGES[cadrage]}
        {...(prioritaire ? { fetchPriority: 'high' } : { loading: 'lazy', decoding: 'async' })}
      />
    </picture>
  )
}
