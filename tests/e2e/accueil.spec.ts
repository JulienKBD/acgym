import { attendreSansDefiler, expect, seConnecter, test, verifierAccessibilite } from './aides'

// Le 14 décembre 2026 est un lundi ordinaire. L'ordinateur du visiteur est à l'heure de Paris.
const heureDuClub = (heure: string) => ({ time: new Date(`2026-12-14T${heure}:00+04:00`) })
test.use({ timezoneId: 'Europe/Paris' })

test.describe('haut de page', () => {
  test('le titre, où on est et le bouton d’essai se voient sans défiler', async ({ page }) => {
    await page.goto('/')

    const titre = page.getByRole('heading', { level: 1 })
    await expect(titre).toHaveText('Entraîne-toi quand tu veux. 4h – minuit, 7j/7.')
    await attendreSansDefiler(page, page.getByText('Salle de sport à L’Étang-Salé, La Réunion'))
    await attendreSansDefiler(page, titre)

    const haut = page.getByRole('region', { name: 'Entraîne-toi' })
    const essai = haut.getByRole('link', { name: 'Réserver mon essai gratuit' })
    await attendreSansDefiler(page, essai)
    await expect(essai).toHaveAttribute('href', '/essai')
    await expect(haut.getByRole('link', { name: 'Voir les formules' })).toHaveAttribute(
      'href',
      '/formules',
    )

    // L'écran d'un iPhone SE, une fois retirées les barres de Safari.
    const { width } = page.viewportSize()!
    await page.setViewportSize({ width, height: width < 768 ? 548 : 650 })
    await attendreSansDefiler(page, titre)
    await attendreSansDefiler(page, essai)
  })

  test('la grande photo est chargée en priorité, les autres attendent', async ({ page }) => {
    await page.goto('/')
    const priorites = await page
      .locator('picture img')
      .evaluateAll((images: HTMLImageElement[]) => images.map((image) => image.loading))
    expect(priorites[0]).toBe('auto')
    expect(priorites.slice(1).every((chargement) => chargement === 'lazy')).toBe(true)
  })
})

test.describe('l’heure qu’il est', () => {
  const tubes = '[data-tubes] > [data-allume]'
  const maintenant = '[data-tubes] > [data-maintenant]'

  test('ouvert : le site le dit, quel que soit le fuseau du visiteur', async ({ page }) => {
    await page.clock.install(heureDuClub('22:14'))
    await page.goto('/')

    await expect(page.getByText('Ouvert en ce moment, jusqu’à minuit.')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Il est 22h14. C’est ouvert.' })).toBeVisible()
    await expect(page.locator(tubes)).toHaveCount(20)
    await expect(page.locator(maintenant)).toHaveCount(1)
  })

  test('fermé : le site donne l’heure d’ouverture, puis se met à jour tout seul', async ({
    page,
  }) => {
    await page.clock.install(heureDuClub('03:59'))
    await page.goto('/')

    await expect(page.getByText('Fermé. On ouvre à 4h.')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'On ouvre à 4h.' })).toBeVisible()
    await expect(page.locator(maintenant)).toHaveCount(0)

    await page.clock.runFor('01:30')
    await expect(page.getByText('Ouvert en ce moment, jusqu’à minuit.')).toBeVisible()
  })

  test.describe('sans script', () => {
    test.use({ javaScriptEnabled: false })

    test('les horaires restent affichés, sans rien affirmer de faux', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByText('Tous les jours, de 4h à minuit.')).toBeVisible()
      await expect(page.getByRole('heading', { name: 'Viens quand tu veux.' })).toBeVisible()
    })
  })
})

test('les parties sans contenu n’apparaissent pas, les autres oui', async ({ page }) => {
  await page.goto('/')
  for (const nom of ['Ton objectif', 'Choisis ta zone', 'Comment ça marche', 'Les formules']) {
    await expect(page.getByRole('heading', { level: 2, name: nom })).toBeVisible()
  }
  // Ni avis ni coachs au départ : le club doit d'abord les fournir.
  await expect(page.getByRole('heading', { name: 'Ils s’entraînent ici' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'L’équipe' })).toHaveCount(0)
})

test('une question s’ouvre d’un geste', async ({ page }) => {
  await page.goto('/')
  const reponse = page.getByText('chacun avance à son rythme')
  await expect(reponse).toBeHidden()
  await page.getByText('Je débute, je vais être perdu ?').click()
  await expect(reponse).toBeVisible()
})

test('une partie décochée dans l’admin disparaît du site', async ({ page }) => {
  await seConnecter(page)
  const cocher = (objectifs: boolean) =>
    page.request.post('/api/globals/accueil', {
      data: { sections: { objectifs }, _status: 'published' },
    })

  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Ton objectif' })).toBeVisible()

  expect((await cocher(false)).ok()).toBe(true)
  await expect(async () => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Ton objectif' })).toHaveCount(0)
  }).toPass()

  await cocher(true)
})

test.describe('barre du téléphone', () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) >= 768, 'sur téléphone seulement')

  test('essai, appel et itinéraire restent sous le pouce', async ({ page }) => {
    await page.goto('/')
    const barre = page.getByRole('navigation', { name: 'Accès rapide' })
    const adresses = {
      Essai: '/essai',
      Appeler: 'tel:+262262100389',
      Itinéraire: 'https://maps.app.goo.gl/Q49xGb9cHMDeXGRL6',
    }
    for (const position of [0, 4000]) {
      await page.mouse.wheel(0, position)
      for (const [nom, adresse] of Object.entries(adresses)) {
        const lien = barre.getByRole('link', { name: nom, exact: true })
        await expect(lien).toBeInViewport({ ratio: 1 })
        await expect(lien).toHaveAttribute('href', adresse)
        expect((await lien.boundingBox())!.height).toBeGreaterThanOrEqual(44)
      }
    }
  })

  test('le menu s’ouvre et se ferme, au doigt et au clavier', async ({ page }) => {
    await page.goto('/')
    const formules = page
      .getByRole('navigation', { name: 'Pages du site' })
      .getByRole('link', { name: 'Formules' })
    await page.getByText('Menu', { exact: true }).click()
    await expect(formules).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(formules).toBeHidden()

    await page.getByText('Menu', { exact: true }).click()
    await page.mouse.click(180, 600)
    await expect(formules).toBeHidden()
  })
})

test('aucun défilement horizontal, même sur un petit téléphone', async ({ page }) => {
  for (const width of [320, 375, 768, 1280]) {
    await page.setViewportSize({ width, height: 700 })
    await page.goto('/')
    const depassement = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(depassement, `${width} px de large`).toBe(0)
  }
})

test('est accessible de haut en bas, questions ouvertes', async ({ page }) => {
  await page.goto('/')
  await page
    .locator('details')
    .evaluateAll((elements: HTMLDetailsElement[]) => elements.forEach((e) => (e.open = true)))
  await verifierAccessibilite(page)
})
