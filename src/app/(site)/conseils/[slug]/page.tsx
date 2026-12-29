import type { Metadata, ResolvingMetadata } from 'next'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { preparerOuverture } from '../../../../lib/ouverture'
import { afficherDateComplete } from '../../../../lib/temps'
import { BoutonEssai } from '../../../../site/composants/Bouton'
import { CarteArticle } from '../../../../site/composants/CarteArticle'
import { HeuresDuClub } from '../../../../site/composants/HeuresDuClub'
import { estAffichable, Photo } from '../../../../site/composants/Photo'
import { Section, Bronze } from '../../../../site/composants/Section'
import { TexteArticle } from '../../../../site/composants/TexteArticle'
import { contenuDuSite } from '../../../../site/contenu'
import { DonneesStructurees, photoDePartage, unArticle } from '../../../../site/referencement'
import { numeroDeCategorie } from '../../../../site/sections/Conseils'

const A_LIRE_ENSUITE = 3

type Props = { params: Promise<{ slug: string }> }

const lire = cache(async (slug: string) => (await contenuDuSite()).article(slug))

export async function generateMetadata(
  { params }: Props,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const article = (await lire((await params).slug)) ?? notFound()
  const partage = photoDePartage(article.couverture)
  return {
    title: article.seo?.titre || `${article.titre} — AC GYM`,
    description: article.seo?.description || article.extrait,
    // Définir « openGraph » remplace tout celui du gabarit : on ne le fait que pour la photo.
    ...(partage
      ? { openGraph: { ...(await parent).openGraph, images: [partage] } as Metadata['openGraph'] }
      : {}),
  }
}

export default async function PageArticle({ params }: Props) {
  const article = (await lire((await params).slug)) ?? notFound()
  const site = await contenuDuSite()
  const [club, fermetures, articles] = await Promise.all([
    site.club(),
    site.fermetures(),
    site.articles(),
  ])
  const { titre, extrait, date, auteur, categorie, couverture, contenu } = article
  const jour = date.slice(0, 10)
  const memeSujet = (autre: (typeof articles)[number]) =>
    Number(numeroDeCategorie(autre) === numeroDeCategorie(article))
  const ensuite = articles
    .filter(({ id }) => id !== article.id)
    .sort((a, b) => memeSujet(b) - memeSujet(a))
    .slice(0, A_LIRE_ENSUITE)

  return (
    <>
      <DonneesStructurees donnees={unArticle(article, process.env.URL_SITE || '')} />
      <article className="contenu pt-10 pb-14 md:pt-16 md:pb-20">
        <header className="max-w-4xl">
          <p>
            <a
              href={
                categorie && typeof categorie === 'object'
                  ? `/conseils/categorie/${categorie.slug}`
                  : '/conseils'
              }
              className="inline-block py-1 font-semibold underline underline-offset-4"
            >
              {categorie && typeof categorie === 'object' ? categorie.nom : 'Conseils'}
            </a>
          </p>
          <h1 className="mt-2 text-grand">{titre}</h1>
          <p className="mt-4 max-w-2xl text-lg text-discret md:text-xl">{extrait}</p>
          <p className="mt-4 text-[0.9375rem] text-discret">
            {auteur && `${auteur}, `}
            <time dateTime={jour}>{afficherDateComplete(jour)}</time>
          </p>
        </header>
        {estAffichable(couverture) && (
          <div className="photo-club mt-8 aspect-3/2 rounded-carte md:aspect-21/9">
            <Photo photo={couverture} tailles="(min-width: 1408px) 80rem, 100vw" prioritaire />
          </div>
        )}
        <div className="texte mt-10 text-lg">
          <TexteArticle contenu={contenu} />
        </div>
      </article>

      <Section
        id="essayer"
        className="border-t border-trait"
        titre={
          <>
            Passe à la <Bronze>pratique</Bronze>
          </>
        }
        intro="Ta première séance à AC GYM est gratuite. Tu choisis ton créneau, il est confirmé tout de suite."
      >
        <BoutonEssai emplacement="article" />
        <HeuresDuClub
          club={club}
          ouverture={preparerOuverture(club.horaires ?? [], fermetures)}
          className="mt-12"
        />
      </Section>

      {ensuite.length > 0 && (
        <Section id="ensuite" titre="À lire ensuite" className="border-t border-trait">
          <ul className="grid gap-x-6 gap-y-12 md:grid-cols-3">
            {ensuite.map((autre) => (
              <li key={autre.id}>
                <CarteArticle article={autre} />
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  )
}
