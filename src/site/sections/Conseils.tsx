import type { Categorie } from '../../payload-types'
import { CarteArticle } from '../composants/CarteArticle'
import type { ResumeArticle } from '../lecture'

/** Une catégorie sans article n'est pas proposée. */
export function categoriesRemplies(categories: Categorie[], articles: ResumeArticle[]) {
  return categories.filter(({ id }) =>
    articles.some((article) => numeroDeCategorie(article) === id),
  )
}

export const numeroDeCategorie = ({ categorie }: ResumeArticle) =>
  typeof categorie === 'object' ? categorie?.id : categorie

/** Les filtres sont de vraies pages : Google les lit, et elles marchent sans JavaScript. */
export function Conseils({
  articles,
  categories,
  choisie,
}: {
  articles: ResumeArticle[]
  categories: Categorie[]
  choisie?: Categorie
}) {
  const alaUne = choisie
    ? undefined
    : (articles.find(({ misEnAvant }) => misEnAvant) ?? articles[0])
  const autres = articles.filter((article) => article !== alaUne)
  const liens = [
    { href: '/conseils', nom: 'Tous', actif: !choisie },
    ...categories.map(({ slug, nom }) => ({
      href: `/conseils/categorie/${slug}`,
      nom,
      actif: slug === choisie?.slug,
    })),
  ]

  return (
    <div className="contenu pt-8 pb-16 md:pb-24">
      {categories.length > 0 && (
        <nav aria-label="Catégories" className="mb-10">
          <ul className="flex flex-wrap gap-2">
            {liens.map(({ href, nom, actif }) => (
              <li key={href}>
                <a
                  href={href}
                  aria-current={actif ? 'page' : undefined}
                  className={`block rounded-bouton border px-4 py-2 font-semibold no-underline! ${
                    actif
                      ? 'border-clair bg-clair text-nuit'
                      : 'border-[#52525b] hover:border-clair'
                  }`}
                >
                  {nom}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      {alaUne && <CarteArticle article={alaUne} grande />}
      {autres.length > 0 && (
        <>
          <h2 className="sr-only">{alaUne ? 'Les autres articles' : 'Les articles'}</h2>
          <ul className={`grid gap-x-6 gap-y-12 md:grid-cols-3 ${alaUne ? 'mt-16' : ''}`}>
            {autres.map((article) => (
              <li key={article.id}>
                <CarteArticle article={article} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
