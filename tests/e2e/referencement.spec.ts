import { expect, test } from './aides'
import { ADRESSE } from './reglages'

const PAGES = [
  '/',
  '/formules',
  '/la-salle',
  '/planning',
  '/conseils',
  '/conseils/bien-manger-avant-une-seance',
  '/contact',
  '/essai',
]

test('chaque page a son titre, sa description, son adresse officielle et sa photo de partage', async ({
  page,
  request,
}) => {
  const titres = new Set<string>()
  for (const chemin of PAGES) {
    await page.goto(chemin)
    const contenu = (selecteur: string) => page.locator(selecteur).getAttribute('content')
    titres.add(await page.title())
    const description = (await contenu('meta[name="description"]'))!
    expect(description.length, chemin).toBeGreaterThan(30)
    await expect(page.locator('link[rel="canonical"]'), chemin).toHaveAttribute(
      'href',
      ADRESSE + (chemin === '/' ? '' : chemin),
    )
    expect(await contenu('meta[property="og:title"]'), chemin).toBe(await page.title())
    expect(await contenu('meta[property="og:description"]'), chemin).toBe(description)
    const image = (await contenu('meta[property="og:image"]'))!
    expect(image, chemin).toMatch(new RegExp(`^${ADRESSE}/images/`))
    expect((await request.get(image)).status(), image).toBe(200)
  }
  expect(titres.size).toBe(PAGES.length)
})

test('Google reçoit les données du club, des questions et des articles', async ({ page }) => {
  const types = async (chemin: string) => {
    await page.goto(chemin)
    const blocs = await page.locator('script[type="application/ld+json"]').allTextContents()
    return blocs.map((bloc) => (JSON.parse(bloc) as { '@type': string })['@type'])
  }
  expect(await types('/')).toEqual(expect.arrayContaining(['ExerciseGym', 'FAQPage']))
  expect(await types('/contact')).toContain('ExerciseGym')
  expect(await types('/conseils/bien-manger-avant-une-seance')).toContain('Article')
})

test('le plan du site liste ce qui existe, et chaque adresse répond', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text()
  expect(robots).toContain(`Sitemap: ${ADRESSE}/sitemap.xml`)
  expect(robots).toContain('Disallow: /admin')

  const reponse = await request.get('/sitemap.xml')
  expect(reponse.headers()['content-type']).toContain('xml')
  expect(reponse.headers()['x-robots-tag']).toBeUndefined()
  const adresses = [...(await reponse.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, un]) => un!)
  for (const chemin of [...PAGES, '/conseils/categorie/nutrition'])
    expect(adresses).toContain(chemin === '/' ? `${ADRESSE}/` : ADRESSE + chemin)
  expect(adresses.join()).not.toMatch(/merci|introuvable|admin/)
  for (const adresse of adresses) expect((await request.get(adresse)).status(), adresse).toBe(200)
})
