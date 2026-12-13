import { expect, seConnecter, test } from './aides'
import { COMPTES } from './reglages'

const RESERVES_A_LA_DIRECTION = [
  '/admin/collections/formules',
  '/admin/collections/coachs',
  '/admin/collections/utilisateurs',
  '/admin/globals/bandeau-promo',
  '/admin/globals/accueil',
  '/admin/globals/creneaux-essai',
]

test('l’accueil ne voit ni les prix, ni les promos, ni les comptes', async ({
  page,
  anomalies,
}) => {
  await seConnecter(page, 'accueil')

  // Ni dans le menu, ni sur le tableau de bord.
  await expect(page.getByText('Cours de la semaine')).not.toHaveCount(0)
  for (const interdit of ['Formules et prix', 'Bandeau promo', 'Comptes de l’équipe']) {
    await expect(page.getByText(interdit)).toHaveCount(0)
  }

  // Taper l'adresse à la main ne change rien.
  for (const adresse of RESERVES_A_LA_DIRECTION) {
    await page.goto(adresse)
    await expect(page.getByRole('heading', { name: 'Rien n’a été trouvé' }), adresse).toBeVisible()
  }
  const { docs } = await (await page.request.get('/api/formules?limit=1')).json()
  const refus = await page.request.patch(`/api/formules/${docs[0].id}`, { data: { prix: 1 } })
  expect(refus.status()).toBe(403)

  // Le navigateur signale chaque page introuvable : c'est ce qu'on vérifie ici.
  anomalies.splice(0, anomalies.length, ...anomalies.filter((texte) => !texte.includes('404')))
})

test('le gérant change un prix et le publie', async ({ page }) => {
  await seConnecter(page, 'gerant')
  const { docs } = await (
    await page.request.get('/api/formules?where[nom][equals]=Week%20Pass')
  ).json()
  const fixerLePrix = (prix: number) =>
    page.request.patch(`/api/formules/${docs[0].id}`, { data: { prix, _status: 'published' } })
  await fixerLePrix(25)

  await page.goto('/admin/collections/formules')
  const ligne = page.getByRole('row', { name: /Week Pass/ })
  await expect(ligne).toContainText('25 €')

  await ligne.getByRole('link', { name: 'Week Pass' }).click()
  const prix = page.getByRole('spinbutton', { name: 'Prix en euros' })
  await expect(prix).toHaveValue('25')
  await prix.fill('27.5')
  await page.getByRole('button', { name: 'Publier les modifications' }).click()
  await expect(page.getByText('mis à jour avec succès').first()).toBeVisible()

  await page.goto('/admin/collections/formules')
  await expect(ligne).toContainText('27,50 €')

  await fixerLePrix(25)
})

test('chaque écran parle français, sans reste technique', async ({ page }) => {
  await seConnecter(page, 'admin')

  const menu = page.locator('nav a[href*="/collections/"], nav a[href*="/globals/"]')
  const adresses = await menu.evaluateAll((liens: HTMLAnchorElement[]) =>
    liens.map((lien) => new URL(lien.href).pathname),
  )
  expect(adresses).toHaveLength(18)

  for (const adresse of adresses) {
    await page.goto(adresse)
    await expect(page.getByRole('heading', { level: 1 }), adresse).toBeVisible()
    const texte = await page.locator('body').innerText()
    expect(texte, adresse).not.toMatch(/\b(?:general|version|fields|error):\w+/)
    expect(texte, adresse).not.toMatch(/\(e\) nouveau ou nouvelle/)
    await expect(page.getByRole('link', { name: 'API', exact: true }), adresse).toHaveCount(0)
  }
})

test('les listes se lisent d’un coup d’œil', async ({ page }) => {
  await seConnecter(page, 'gerant')

  // Plus de dix questions : elles tiennent sur une page, et se trient en les faisant glisser.
  await page.goto('/admin/collections/faq')
  await expect(page.getByRole('row')).toHaveCount(12)

  await page.goto('/admin/globals/la-salle')
  for (const zone of ['Cardio', 'Musculation', 'Cross-training']) {
    await expect(page.getByText(zone, { exact: true })).toBeVisible()
  }
})

test('la page de connexion est celle du club', async ({ page }) => {
  await page.goto('/admin/login')
  await expect(page.getByRole('img', { name: 'AC GYM' })).toBeVisible()
  await expect(page.locator('link[rel="icon"]').first()).toHaveAttribute('href', /icone|favicon/)
})

test('un téléphone d’essai s’appelle d’un geste', async ({ page }) => {
  await seConnecter(page, 'accueil')
  const creation = await page.request.post('/api/demandes-essai', {
    data: {
      prenom: 'Prénom de test',
      telephone: '+262692123456',
      creneau: '2027-01-05T05:00:00.000Z',
      statut: 'reserve',
    },
  })
  expect(creation.status()).toBe(201)

  await page.goto('/admin/collections/demandes-essai')
  await expect(page.getByRole('link', { name: '0692 12 34 56' })).toHaveAttribute(
    'href',
    'tel:+262692123456',
  )

  // L'accueil ne peut pas supprimer : c'est la direction qui range derrière le test.
  const { doc } = await creation.json()
  expect((await page.request.delete(`/api/demandes-essai/${doc.id}`)).status()).toBe(403)
  await page.request.post('/api/utilisateurs/login', { data: COMPTES.gerant })
  expect((await page.request.delete(`/api/demandes-essai/${doc.id}`)).status()).toBe(200)
})
