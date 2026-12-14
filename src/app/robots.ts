import type { MetadataRoute } from 'next'

// Lu à chaque demande : l'adresse du site n'est connue qu'en ligne.
export const dynamic = 'force-dynamic'

export default function robots(): MetadataRoute.Robots {
  const site = process.env.URL_SITE
  return {
    rules: { userAgent: '*', disallow: ['/admin', '/api', '/actions'] },
    ...(site ? { sitemap: `${site}/sitemap.xml` } : {}),
  }
}
