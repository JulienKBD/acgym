import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { preparerOuverture } from '../../../../../lib/ouverture'
import { HautDePage } from '../../../../../site/composants/HautDePage'
import { contenuDuSite } from '../../../../../site/contenu'
import {
  categoriesRemplies,
  Conseils,
  numeroDeCategorie,
} from '../../../../../site/sections/Conseils'
import { Essayer } from '../../../../../site/sections/Essayer'

type Props = { params: Promise<{ slug: string }> }

async function lire({ params }: Props) {
  const { slug } = await params
  const site = await contenuDuSite()
  const [articles, toutes] = await Promise.all([site.articles(), site.categories()])
  const categories = categoriesRemplies(toutes, articles)
  const choisie = categories.find((categorie) => categorie.slug === slug) ?? notFound()
  return {
    categories,
    choisie,
    articles: articles.filter((article) => numeroDeCategorie(article) === choisie.id),
  }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { nom } = (await lire(props)).choisie
  return {
    title: `${nom} : les conseils d’AC GYM, L’Étang-Salé`,
    description: `Tous les articles « ${nom} » de l’équipe d’AC GYM, salle de sport à L’Étang-Salé, La Réunion.`,
  }
}

export default async function PageCategorie(props: Props) {
  const contenu = await lire(props)
  const site = await contenuDuSite()
  const [club, fermetures] = await Promise.all([site.club(), site.fermetures()])
  return (
    <>
      <HautDePage titre={contenu.choisie.nom} />
      <Conseils {...contenu} />
      <Essayer club={club} ouverture={preparerOuverture(club.horaires ?? [], fermetures)} />
    </>
  )
}
