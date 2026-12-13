import { expect, seConnecter, test, verifierAccessibilite } from './aides'
import { COMPTES } from './reglages'

test.describe('page publique', () => {
  test('ne charge qu’un petit script, le nôtre', async ({ page }) => {
    const scripts: string[] = []
    page.on('request', (requete) => {
      if (requete.resourceType() === 'script') scripts.push(requete.url())
    })

    await page.goto('/')

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(scripts.map((adresse) => new URL(adresse).pathname)).toEqual([
      expect.stringMatching(/^\/js\/site-\w+\.js$/),
    ])
  })

  test('est accessible', async ({ page }) => {
    await page.goto('/')
    await verifierAccessibilite(page)
  })

  test('un script injecté ne s’exécute pas', async ({ page, anomalies }) => {
    await page.goto('/')

    const execute = await page.evaluate(() => {
      const script = document.createElement('script')
      script.textContent = 'window.pirate = true'
      document.head.appendChild(script)
      return 'pirate' in window
    })

    expect(execute).toBe(false)
    expect(anomalies.some((anomalie) => anomalie.startsWith('CSP : script-src'))).toBe(true)
    anomalies.length = 0
  })

  test('donne une icône à l’onglet du navigateur', async ({ page, request }) => {
    await page.goto('/')
    const declarees = await page
      .locator('link[rel="icon"], link[rel="apple-touch-icon"]')
      .evaluateAll((liens: HTMLLinkElement[]) => liens.map((lien) => lien.href))

    expect(declarees).toHaveLength(3)
    for (const adresse of declarees) {
      const icone = await request.get(adresse)
      expect(icone.status(), adresse).toBe(200)
      expect(icone.headers()['content-type'], adresse).toMatch(/^image\//)
    }
  })

  test('peut être gardée en cache, et reste visible par Google', async ({ request }) => {
    const entetes = (await request.get('/')).headers()
    expect(entetes['cloudflare-cdn-cache-control']).toContain('public')
    expect(entetes['x-robots-tag']).toBeUndefined()
  })
})

test.describe('back-office', () => {
  test('connexion, puis ajout d’une photo, sans aucune alerte de sécurité', async ({ page }) => {
    await seConnecter(page)

    await page.goto('/admin/collections/medias/create')
    await page
      .locator('input[type="file"]')
      .first()
      .setInputFiles({
        name: 'Salle Été.jpg',
        mimeType: 'image/jpeg',
        buffer: await page.request
          .get('/api/medias/file/espace-musculation.jpg')
          .then((reponse) => reponse.body()),
      })
    await page.getByLabel('Description de la photo').fill('La salle en été')
    await page.getByRole('button', { name: 'Sauvegarder' }).click()
    await expect(page.getByText('créé(e) avec succès')).toBeVisible()

    await page.goto('/admin/collections/medias')
    const miniature = page.locator('img[src*="salle-ete.jpg"]').first()
    await expect(miniature).toBeVisible()
    expect(await miniature.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(320)
  })

  test('la session tient dans un cookie illisible par les scripts', async ({ request }) => {
    const reponse = await request.post('/api/utilisateurs/login', { data: COMPTES.gerant })
    const cookie = reponse.headers()['set-cookie'] ?? ''

    expect(reponse.status()).toBe(200)
    expect(await reponse.json()).not.toHaveProperty('token')
    for (const protection of ['HttpOnly', 'Secure', 'SameSite=Lax']) {
      expect(cookie).toContain(protection)
    }
  })

  test('une personne non connectée ne lit aucun compte', async ({ request }) => {
    expect((await request.get('/api/utilisateurs')).status()).toBe(403)
  })
})

test('une photo est servie en AVIF à la bonne taille, puis gardée un an', async ({ page }) => {
  await seConnecter(page)
  const { docs } = await (
    await page.request.get('/api/medias?where[filename][equals]=espace-musculation.jpg')
  ).json()

  const photo = await page.request.get(`/images/640/${docs[0].version}/espace-musculation.jpg.avif`)

  expect(photo.status()).toBe(200)
  expect(photo.headers()['content-type']).toBe('image/avif')
  expect(photo.headers()['cache-control']).toBe('public, max-age=31536000, immutable')
})
