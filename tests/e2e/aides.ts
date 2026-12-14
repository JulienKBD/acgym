import AxeBuilder from '@axe-core/playwright'
import { test as base, expect, type Locator, type Page } from '@playwright/test'
import { COMPTES } from './reglages'

export { expect }

type Aides = {
  /** Erreurs de console, scripts en échec et violations de la CSP. Doit rester vide. */
  anomalies: string[]
}

export const test = base.extend<Aides>({
  anomalies: [
    async ({ page }, use) => {
      const anomalies: string[] = []
      page.on('console', (message) => {
        if (message.type() === 'error') anomalies.push(message.text())
      })
      page.on('pageerror', (erreur) => anomalies.push(`script : ${erreur.message}`))
      await page.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', (violation) => {
          console.error(`CSP : ${violation.violatedDirective} bloque ${violation.blockedURI}`)
        })
      })
      await use(anomalies)
      expect(anomalies, 'erreurs de console ou violations de la CSP').toEqual([])
    },
    { auto: true },
  ],
})

/** Aucune barrière sérieuse pour une personne handicapée (WCAG 2.2 AA). */
export async function verifierAccessibilite(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze()
  expect(
    violations.map(({ id, help, nodes }) => `${id} : ${help} → ${nodes.map((n) => n.target)}`),
  ).toEqual([])
}

/** Entier à l'écran, sans défiler, et pas caché sous la barre du téléphone. */
export async function attendreSansDefiler(page: Page, element: Locator) {
  await expect(element).toBeInViewport({ ratio: 1 })
  const { y, height } = (await element.boundingBox())!
  // `null` sur un ordinateur, où la barre n'est pas affichée.
  const barre = await page.locator('nav[aria-label="Accès rapide"]').boundingBox()
  if (barre) expect(y + height, 'caché par la barre du bas').toBeLessThanOrEqual(barre.y)
}

export async function seConnecter(page: Page, role: keyof typeof COMPTES = 'gerant') {
  const { email, password } = COMPTES[role]
  await page.goto('/admin/login')
  await page.getByRole('textbox', { name: 'E-mail' }).fill(email)
  await page.getByRole('textbox', { name: 'Mot de passe' }).fill(password)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await page.waitForURL('**/admin')
}

/** Le widget de Turnstile, sans réseau. La vérification côté serveur, elle, a bien lieu. */
export async function imiterTurnstile(page: Page, jeton = 'humain') {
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

/** Rien ne dépasse à droite, même sur un très petit téléphone. */
export async function verifierLargeur(page: Page) {
  for (const width of [320, 375, 768, 1024]) {
    await page.setViewportSize({ width, height: 700 })
    const depassement = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(depassement, `${width} px de large`).toBe(0)
  }
}
