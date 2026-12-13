export const PORT = 8787
export const ADRESSE = `http://localhost:${PORT}`

/** Base D1 et stockage R2 des tests, séparés de ceux de `pnpm dev`. */
export const DOSSIER_DES_DONNEES = '.wrangler/e2e'

const password = 'mot-de-passe-des-tests'

export const COMPTES = {
  admin: { email: 'admin@exemple.re', password, role: 'admin' },
  gerant: { email: 'gerant@exemple.re', password, role: 'gerant' },
  accueil: { email: 'accueil@exemple.re', password, role: 'accueil' },
} as const
