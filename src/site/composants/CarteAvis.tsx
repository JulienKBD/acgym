import type { Avis } from '../../payload-types'
import { Etoile } from './Icones'
import { estAffichable, Photo } from './Photo'

export function CarteAvis({ avis }: { avis: Avis }) {
  const { prenom, note, texte, resultat, source, photo } = avis
  return (
    <figure className="flex h-full flex-col rounded-carte border border-trait bg-surface p-6 md:p-8">
      <p
        className="flex gap-0.5"
        role="img"
        aria-label={`${note} ${note > 1 ? 'étoiles' : 'étoile'} sur 5`}
      >
        {Array.from({ length: 5 }, (_, rang) => (
          <Etoile key={rang} className={`size-5 ${rang < note ? '' : 'text-[#3f3f46]'}`} />
        ))}
      </p>
      <blockquote className="mt-4 text-lg">
        <p>{texte}</p>
      </blockquote>
      <figcaption className="mt-auto flex items-center gap-3 pt-6">
        {estAffichable(photo) && (
          <span className="photo-club size-12 shrink-0 rounded-full">
            <Photo photo={photo} tailles="48px" decor />
          </span>
        )}
        <span>
          <strong className="block font-semibold">{prenom}</strong>
          <span className="text-discret">
            {resultat || (source === 'google' ? 'Avis Google' : 'Membre du club')}
          </span>
        </span>
      </figcaption>
    </figure>
  )
}
