import type { MetadataRoute } from 'next'
import { contenuDuSite } from '../site/contenu'
import { categoriesRemplies } from '../site/sections/Conseils'

export const dynamic = 'force-dynamic'

export default async function planDuSite(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.URL_SITE || 'http://localhost:3000'
  const lecture = await contenuDuSite()
  const [pages, articles, categories] = await Promise.all([
    lecture.pagesDuMenu(),
    lecture.articles(),
    lecture.categories(),
  ])
  return [
    ...['/', '/essai', ...pages.map(({ href }) => href)].map((page) => ({ url: site + page })),
    ...categoriesRemplies(categories, articles).map(({ slug }) => ({
      url: `${site}/conseils/categorie/${slug}`,
    })),
    ...articles.map(({ slug, updatedAt }) => ({
      url: `${site}/conseils/${slug}`,
      lastModified: updatedAt,
    })),
  ]
}
