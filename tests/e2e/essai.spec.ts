import type { Page } from '@playwright/test'
import { attendreSansDefiler, expect, seConnecter, test, verifierAccessibilite } from './aides'
import { ADRESSE_DES_SERVICES } from './reglages'

type Courriel = { to: string[]; subject: string; text: string }

/** Le widget de Turnstile, sans réseau. La vérification côté serveur, elle, a bien lieu. */
async function imiterTurnstile(page: Page, jeton = 'humain') {
  await page.route('https://challenges.cloudflare.com/**', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `window.turnstile = {
        render(_, { callback }) { this.donner = () => setTimeout(() => callback('${jeton}'), 30); this.donner(); return 'w' },
        reset() { this.donner() },
      }`,
    }),
  )
}

const heures = (page: Page) => page.getByRole('group', { name: 'Heure' }).getByRole('radio')
const envoyer = (page: Page) =>
  page.getByRole('main').getByRole('button', { name: 'Réserver mon essai gratuit' }).click()

let numero = Date.now() % 1_000_000
const nouveauTelephone = () => `0692${String(++numero % 1_000_000).padStart(6, '0')}`

async function remplir(page: Page, { prenom = 'Léa', telephone = nouveauTelephone() } = {}) {
  await heures(page).last().check({ force: true })
  await page.getByLabel('Prénom').fill(prenom)
  await page.getByLabel('Téléphone').fill(telephone)
  await page.getByRole('checkbox', { name: /J’accepte/ }).check()
  return telephone
}

test('du bouton de l’accueil à la confirmation : le club est prévenu, le créneau est pris', async ({
  page,
  request,
}) => {
  await imiterTurnstile(page)
  await page.goto('/')
  await page
    .getByRole('region', { name: 'Entraîne-toi' })
    .getByRole('link', { name: 'Réserver mon essai gratuit' })
    .click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ton essai gratuit')

  await heures(page).first().waitFor({ state: 'attached' })
  const prenom = `Léa${'abcdefghij'[numero % 10]}`
  const telephone = await remplir(page, { prenom })
  const choisie = await heures(page).last().inputValue()
  await page.getByLabel(/^Email/).fill('lea@exemple.re')
  await envoyer(page)

  await page.waitForURL('**/essai/merci')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('C’est réservé.')
  await expect(
    page.getByText(/^(lundi|mardi|mercredi|jeudi|vendredi|samedi) .+ à .+h/),
  ).toBeVisible()
  const agenda = page.getByRole('link', { name: 'Ajouter à mon agenda' })
  const fichier = await request.get((await agenda.getAttribute('href'))!)
  expect(await fichier.text()).toContain('SUMMARY:Séance d’essai à AC GYM')
  await verifierAccessibilite(page)

  // Le club et la personne ont reçu leur email.
  const boite = (await (await request.get(`${ADRESSE_DES_SERVICES}/boite`)).json()) as Courriel[]
  expect(boite.filter(({ subject }) => subject.includes(prenom)).at(-1)).toMatchObject({
    to: ['essais@exemple.re'],
  })
  expect(boite.at(-1)!.to.concat(boite.at(-2)!.to)).toContain('lea@exemple.re')

  // L'heure n'est plus proposée, et la réservation est dans l'admin.
  await page.goto('/essai')
  await heures(page).first().waitFor({ state: 'attached' })
  expect(
    await heures(page).evaluateAll((tous: HTMLInputElement[]) => tous.map((un) => un.value)),
  ).not.toContain(choisie)
  await seConnecter(page, 'accueil')
  await page.goto('/admin/collections/demandes-essai')
  const affiche = telephone.replace(/^(\d{4})(\d\d)(\d\d)(\d\d)$/, '$1 $2 $3 $4')
  await expect(page.getByRole('row').filter({ hasText: affiche })).toContainText(prenom)

  // Le tableau de bord montre la séance à venir et compte le chemin parcouru.
  await page.goto('/admin')
  await expect(page.getByRole('region', { name: 'Prochains essais' })).toContainText(affiche)
  const semaine = page.getByRole('table').getByRole('row').nth(1)
  for (const colonne of [0, 1, 2])
    await expect(semaine.getByRole('cell').nth(colonne)).not.toHaveText('0')
})

test('les erreurs sont expliquées sous chaque champ, sans rien effacer', async ({ page }) => {
  await imiterTurnstile(page)
  await page.goto('/essai')
  await heures(page).first().waitFor({ state: 'attached' })
  await page.getByLabel('Prénom').fill('Léa')
  await page.getByLabel('Téléphone').fill('12')
  await envoyer(page)

  await expect(page.getByText('Choisis un créneau.')).toBeVisible()
  await expect(page.getByText('Ce numéro ne ressemble pas à un téléphone.')).toBeVisible()
  await expect(page.getByText(/Coche la case/)).toBeVisible()
  const telephone = page.getByLabel('Téléphone')
  await expect(telephone).toHaveAttribute('aria-invalid', 'true')
  await expect(telephone).toHaveAccessibleDescription(/ne ressemble pas/)
  await expect(page.getByLabel('Prénom')).toHaveValue('Léa')
  await verifierAccessibilite(page)

  // Le message part dès que c'est corrigé.
  await telephone.fill('0692 12 34 56')
  await expect(page.getByText('Ce numéro ne ressemble pas à un téléphone.')).toBeHidden()
})

test('créneau pris entre-temps : on le dit, on garde la saisie et on rafraîchit les heures', async ({
  page,
  browser,
  anomalies,
}) => {
  await imiterTurnstile(page)
  await page.goto('/essai')
  await heures(page).first().waitFor({ state: 'attached' })
  await remplir(page, { prenom: 'Lente' })
  const convoitee = await heures(page).last().inputValue()

  const rapide = await (await browser.newContext()).newPage()
  await imiterTurnstile(rapide)
  await rapide.goto('/essai')
  await heures(rapide).first().waitFor({ state: 'attached' })
  await remplir(rapide, { prenom: 'Rapide' })
  await envoyer(rapide)
  await rapide.waitForURL('**/essai/merci')

  await envoyer(page)
  await expect(page.getByText('Ce créneau vient d’être pris.')).toBeVisible()
  // Le navigateur note lui-même ce refus, qui est normal.
  expect(anomalies.splice(0)).toEqual([expect.stringContaining('409')])
  await expect(page.getByLabel('Prénom')).toHaveValue('Lente')
  await expect(page.locator(`input[value="${convoitee}"]`)).toHaveCount(0)

  // La même personne en choisit un autre : c'est bon.
  await heures(page).last().check({ force: true })
  await envoyer(page)
  await page.waitForURL('**/essai/merci')
})

test('un robot, une panne de réseau : un message clair, et le formulaire reste utilisable', async ({
  page,
  anomalies,
}) => {
  await imiterTurnstile(page, 'robot')
  await page.goto('/essai')
  await heures(page).first().waitFor({ state: 'attached' })
  await remplir(page)
  await envoyer(page)
  await expect(page.getByRole('alert')).toContainText('0262 10 03 89')

  await page.route('**/actions/reserver', (route) => route.abort())
  await envoyer(page)
  await expect(page.getByRole('alert')).toContainText('Pas de connexion')
  await expect(
    page.getByRole('main').getByRole('button', { name: 'Réserver mon essai gratuit' }),
  ).toBeEnabled()
  // Le navigateur note lui-même le refus et la coupure.
  anomalies.length = 0
})

test('un navigateur qui bloque le stockage réserve quand même', async ({ page }) => {
  await imiterTurnstile(page)
  await page.addInitScript(() =>
    Object.defineProperty(window, 'sessionStorage', {
      get() {
        throw new DOMException('bloqué', 'SecurityError')
      },
    }),
  )
  await page.goto('/essai')
  await heures(page).first().waitFor({ state: 'attached' })
  await remplir(page)
  await envoyer(page)
  await page.waitForURL('**/essai/merci', { timeout: 10_000 })
  await expect(page.getByRole('link', { name: 'Itinéraire' }).first()).toBeVisible()
})

test('se remplit au clavier', async ({ page }) => {
  await imiterTurnstile(page)
  await page.goto('/essai')
  await heures(page).first().waitFor({ state: 'attached' })
  await page.getByRole('group', { name: 'Jour' }).getByRole('radio').first().focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Tab')
  while (
    !(await heures(page)
      .first()
      .evaluate((un) => un === document.activeElement))
  ) {
    await page.keyboard.press('Tab')
  }
  await page.keyboard.press('Space')
  await expect(heures(page).first()).toBeChecked()
})

test('est accessible, et le titre se voit sans défiler', async ({ page }) => {
  await page.goto('/essai')
  await heures(page).first().waitFor({ state: 'attached' })
  await attendreSansDefiler(page, page.getByRole('heading', { level: 1 }))
  await verifierAccessibilite(page)
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 700 })
    const depassement = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(depassement, `${width} px de large`).toBe(0)
  }
})

test.describe('sans script', () => {
  test.use({ javaScriptEnabled: false })
  test('le téléphone du club remplace le formulaire', async ({ page }) => {
    await page.goto('/essai')
    await expect(page.getByText(/Pour réserver, appelle-nous/)).toBeVisible()
  })
})
