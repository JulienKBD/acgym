import type { Page } from '@playwright/test'
import { attendreSansDefiler, expect, seConnecter, test, verifierAccessibilite } from './aides'

const prixDe = (page: Page, formule: string) =>
  page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: formule }) })

/** La page vient du cache : la première visite après un changement la fait refaire. */
async function attendre(page: Page, adresse: string, verification: () => Promise<void>) {
  await expect(async () => {
    await page.goto(adresse)
    await verification()
  }).toPass({ timeout: 15_000 })
}

test('les vrais prix du club, avec leurs conditions', async ({ page }) => {
  await page.goto('/formules')

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Des prix clairs.')
  const annuel = prixDe(page, 'Abonnement annuel')
  await expect(annuel).toContainText('34,90 €/ mois avec parrainage')
  await expect(annuel).toContainText('39,90 € / mois sans parrainage')
  await expect(annuel).toContainText('Engagement : un an')
  await expect(annuel).toContainText('10 € de moins par mois que la formule Sans engagement')
  await expect(prixDe(page, 'Sans engagement')).toContainText('49,90 €')
  await expect(prixDe(page, 'Week Pass')).toContainText('25 €/ semaine')
  await expect(prixDe(page, 'Day Pass')).toContainText('10 €/ séance')
  await expect(page.getByText('À payer une seule fois avec un abonnement.')).toBeVisible()

  // Dans Google aussi, le prix le plus bas est annoncé avec sa condition.
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    /à partir de 34,90\s€ par mois avec parrainage\./,
  )
})

test('est accessible', async ({ page }) => {
  await page.goto('/formules')
  await verifierAccessibilite(page)
})

test('le gérant change un prix : il le voit en aperçu, puis tout le monde le voit', async ({
  page,
  browser,
}) => {
  const visiteur = await (await browser.newContext()).newPage()
  await seConnecter(page)

  await page.goto('/admin/collections/formules')
  await page.getByRole('link', { name: 'Sans engagement' }).click()
  const prix = page.getByRole('spinbutton', { name: 'Prix en euros' })
  await expect(prix).toHaveValue('49.9')
  await prix.fill('47.9')
  await page.getByRole('button', { name: 'Garder en brouillon' }).click()
  await expect(page.getByText('avec succès').first()).toBeVisible()

  const ouverture = page.waitForEvent('popup')
  await page.getByRole('link', { name: 'Aperçu' }).click()
  const apercu = await ouverture
  await expect(prixDe(apercu, 'Sans engagement')).toContainText('47,90 €')
  await expect(apercu.getByText('ce qui n’est pas encore publié')).toBeVisible()
  await apercu.close()

  // Personne d'autre ne le voit, même en demandant l'aperçu.
  for (const adresse of ['/formules', '/formules?apercu=1']) {
    await visiteur.goto(adresse)
    await expect(prixDe(visiteur, 'Sans engagement')).toContainText('49,90 €')
  }

  await page.getByRole('button', { name: 'Publier', exact: true }).click()
  await expect(page.getByText('mis à jour avec succès').first()).toBeVisible()

  for (const adresse of ['/formules', '/']) {
    await attendre(visiteur, adresse, () =>
      expect(prixDe(visiteur, 'Sans engagement')).toContainText('47,90 €', { timeout: 1000 }),
    )
  }

  await prix.fill('49.9')
  await page.getByRole('button', { name: 'Publier', exact: true }).click()
  await expect(page.getByText('mis à jour avec succès').first()).toBeVisible()
})

test('le bandeau promo suit ses dates', async ({ page }) => {
  const texte = 'Frais d’inscription offerts jusqu’à dimanche avec l’abonnement annuel'
  const bandeau = page.getByRole('complementary', { name: 'En ce moment' })
  const jour = (decalage: number) =>
    new Date(Date.now() + 4 * 3_600_000 + decalage * 86_400_000).toISOString().slice(0, 10)
  await seConnecter(page)
  const regler = async (reglage: object) => {
    const reponse = await page.request.post('/api/globals/bandeau-promo', {
      data: { texte, lien: '/formules', debut: null, fin: null, ...reglage, _status: 'published' },
    })
    expect(reponse.ok()).toBe(true)
  }

  await page.goto('/')
  await expect(bandeau).toHaveCount(0)

  // Dernier jour aujourd'hui : affiché. Un clic mène à la page choisie.
  await regler({ actif: true, debut: `${jour(-3)}T12:00:00.000Z`, fin: `${jour(0)}T12:00:00.000Z` })
  await attendre(page, '/', () => expect(bandeau).toBeVisible({ timeout: 1000 }))
  await expect(bandeau.getByRole('link', { name: texte })).toHaveAttribute('href', '/formules')
  await attendreSansDefiler(
    page,
    page
      .getByRole('region', { name: 'Entraîne-toi' })
      .getByRole('link', { name: 'Réserver mon essai gratuit' }),
  )
  await verifierAccessibilite(page)

  // La page gardée en cache la montre encore demain matin : le navigateur la retire.
  await page.clock.install({ time: new Date(`${jour(1)}T06:00:00+04:00`) })
  await page.goto('/')
  await expect(bandeau).toHaveCount(0)

  // Pas encore commencée, puis décochée.
  for (const reglage of [{ actif: true, debut: `${jour(2)}T12:00:00.000Z` }, { actif: false }]) {
    await regler({ actif: true })
    await attendre(page, '/', () => expect(bandeau).toBeVisible({ timeout: 1000 }))
    await regler(reglage)
    await attendre(page, '/', () => expect(bandeau).toHaveCount(0, { timeout: 1000 }))
  }
})
