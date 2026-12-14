import {
  expect,
  imiterTurnstile,
  seConnecter,
  test,
  verifierAccessibilite,
  verifierLargeur,
} from './aides'
import { jourDeSemaine, jourReunion, JOURS } from '../../src/lib/temps'
import { ADRESSE_DES_SERVICES } from './reglages'

for (const [chemin, titre] of [
  ['/la-salle', 'La salle'],
  ['/planning', 'Les cours de la semaine'],
  ['/conseils', 'Les conseils du club'],
  ['/conseils/categorie/nutrition', 'Nutrition'],
  ['/conseils/bien-manger-avant-une-seance', 'Bien manger avant une séance'],
  ['/contact', 'Une question ?'],
  ['/mentions-legales', 'Mentions légales'],
  ['/confidentialite', 'Tes données, tes droits'],
] as const) {
  test(`${chemin} est accessible et tient sur tous les écrans`, async ({ page }) => {
    const reponse = await page.goto(chemin)
    expect(reponse!.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(titre)
    await verifierAccessibilite(page)
    await verifierLargeur(page)
  })
}

test('une adresse inconnue : 404, avec le menu, des pages à voir et l’essai', async ({
  page,
  anomalies,
}) => {
  for (const chemin of ['/nimporte/quoi', '/conseils/absent', '/conseils/categorie/absente']) {
    const reponse = await page.goto(chemin)
    expect(reponse!.status(), chemin).toBe(404)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pas de page ici')
  }
  await expect(page).toHaveTitle('Page introuvable — AC GYM')
  const principal = page.getByRole('main')
  await expect(principal.getByRole('link', { name: 'Réserver mon essai gratuit' })).toBeVisible()
  await expect(principal.getByRole('link', { name: 'Formules' })).toBeVisible()
  await verifierAccessibilite(page)
  // Le navigateur note lui-même chaque 404.
  expect(anomalies.splice(0).every((une) => une.includes('404'))).toBe(true)
})

test.describe('planning', () => {
  const aujourdhui = () => jourDeSemaine(jourReunion(new Date()))
  const autreJour = () => JOURS.find((jour) => jour !== aujourdhui() && jour !== 'dimanche')!

  test('un jour à la fois sur téléphone, toute la semaine sur ordinateur', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/planning')
    const cours = (jour: string) => page.getByRole('heading', { name: `Cycling du ${jour}` })
    await expect(cours(aujourdhui())).toBeVisible()
    if (!isMobile) return expect(cours(autreJour())).toBeVisible()

    await expect(cours(autreJour())).toBeHidden()
    await page.getByRole('radio', { name: autreJour() }).check({ force: true })
    await expect(cours(autreJour())).toBeVisible()
    await expect(cours(aujourdhui())).toBeHidden()
  })

  test('le filtre ne garde qu’un type de cours, et le dit', async ({ page }) => {
    await page.goto('/planning')
    const pilates = page.getByRole('heading', { name: /^Pilates/ })
    await page.getByRole('radio', { name: 'Cardio' }).check({ force: true })
    await expect(pilates.locator('visible=true')).toHaveCount(0)
    await expect(page.getByRole('status')).toHaveText('7 cours dans la semaine')

    await page.getByRole('radio', { name: 'Renforcement' }).check({ force: true })
    await expect(page.locator('[data-jour="dimanche"] [data-vide]')).not.toHaveAttribute('hidden')
    await page.getByRole('radio', { name: 'Tous' }).check({ force: true })
    await expect(page.getByRole('status')).toHaveText('13 cours dans la semaine')
  })

  test.describe('sans script', () => {
    test.use({ javaScriptEnabled: false })
    test('toute la semaine se lit', async ({ page }) => {
      await page.goto('/planning')
      for (const jour of JOURS)
        await expect(page.getByRole('heading', { name: `Cycling du ${jour}` })).toBeVisible()
      await expect(page.getByRole('radio', { name: 'Cardio' })).toBeHidden()
    })
  })
})

test('la vidéo ne se charge qu’au clic', async ({ page }) => {
  const demandes: string[] = []
  page.on('request', (requete) => {
    if (requete.url().includes('/videos/')) demandes.push(requete.url())
  })
  await page.goto('/la-salle')
  const lien = page.getByRole('link', { name: 'Lire la vidéo : Visite de la salle' })
  await lien.scrollIntoViewIfNeeded()
  expect(demandes).toEqual([])
  const reponse = page.waitForResponse('**/videos/**')
  await lien.click()
  await expect(page.locator('video')).toBeVisible()
  expect([200, 206]).toContain((await reponse).status())
})

test('des conseils à l’essai, et l’article se retrouve dans son menu', async ({ page }) => {
  await page.goto('/conseils')
  await page.getByRole('link', { name: 'Bien manger avant une séance' }).click()
  await expect(page.getByText('Mange deux heures avant.')).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: 'Et après ?' })).toBeVisible()
  await expect(
    page.locator('header nav a[href="/conseils"][aria-current="true"]').first(),
  ).toBeAttached()
  await page
    .getByRole('region', { name: 'Passe à la pratique' })
    .getByRole('link', { name: 'Réserver mon essai gratuit' })
    .click()
  await expect(page).toHaveURL(/\/essai$/)
})

test('un message part, arrive au club, et attend sa réponse dans l’admin', async ({
  page,
  request,
  isMobile,
}) => {
  await imiterTurnstile(page)
  await page.goto('/contact')
  const prenom = isMobile ? 'Nadia' : 'Karim'
  const envoyer = page.getByRole('button', { name: 'Envoyer mon message' })

  await page.getByLabel('Prénom').fill(prenom)
  await page.getByLabel('Ton email ou ton téléphone').fill('demain')
  await envoyer.click()
  await expect(page.getByText('Écris ton message.')).toBeVisible()
  await expect(page.getByLabel('Ton email ou ton téléphone')).toBeFocused()
  await expect(page.getByLabel('Prénom')).toHaveValue(prenom)
  await verifierAccessibilite(page)

  await page.getByLabel('Ton email ou ton téléphone').fill('0692 12 34 56')
  await page.getByLabel('Ton message').fill('Il y a un parking ?')
  await envoyer.click()
  await expect(page.getByRole('heading', { name: 'C’est envoyé.' })).toBeVisible()

  const boite = (await (await request.get(`${ADRESSE_DES_SERVICES}/boite`)).json()) as {
    subject: string
  }[]
  expect(boite.map(({ subject }) => subject)).toContain(`Message de ${prenom}`)
  await seConnecter(page, 'accueil')
  await page.getByRole('link', { name: /une réponse$/ }).click()
  await expect(page.getByRole('row').filter({ hasText: prenom })).toContainText('parking')
})
