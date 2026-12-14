import { afficherDateComplete } from '../../lib/temps'
import type { ResumeArticle } from '../lecture'
import { estAffichable, Photo } from './Photo'

/** `grande` : l'article à la une, photo et texte côte à côte sur un grand écran. */
export function CarteArticle({ article, grande }: { article: ResumeArticle; grande?: boolean }) {
  const { titre, slug, extrait, couverture, date, categorie } = article
  const Titre = grande ? 'h2' : 'h3'
  return (
    <article
      className={`group relative ${grande ? 'grid items-center gap-x-12 gap-y-5 md:grid-cols-[1.4fr_1fr]' : ''}`}
    >
      <div
        className={`photo-club aspect-3/2 rounded-carte ${estAffichable(couverture) ? '' : 'sans-photo'}`}
      >
        <Photo
          photo={couverture}
          tailles={grande ? '(min-width: 768px) 56vw, 100vw' : '(min-width: 768px) 33vw, 100vw'}
          prioritaire={grande}
          decor
        />
      </div>
      <div className={grande ? '' : 'mt-4'}>
        <p className="text-[0.9375rem] text-discret">
          {categorie && typeof categorie === 'object' && <>{categorie.nom}, </>}
          <time dateTime={date.slice(0, 10)}>{afficherDateComplete(date.slice(0, 10))}</time>
        </p>
        <Titre className={`mt-1 ${grande ? 'text-moyen' : 'text-petit'}`}>
          <a
            href={`/conseils/${slug}`}
            className="underline decoration-transparent underline-offset-4 group-hover:decoration-current after:absolute after:inset-0"
          >
            {titre}
          </a>
        </Titre>
        <p className="mt-2 text-discret">{extrait}</p>
      </div>
    </article>
  )
}
