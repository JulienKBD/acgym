export const PORT = 8787
export const ADRESSE = `http://localhost:${PORT}`

/** Faux Resend et faux Turnstile, lancés avec le Worker par `serveur.mjs`. */
export const PORT_DES_SERVICES = 8799
export const ADRESSE_DES_SERVICES = `http://localhost:${PORT_DES_SERVICES}`

/** Base D1 et stockage R2 des tests, séparés de ceux de `pnpm dev`. */
export const DOSSIER_DES_DONNEES = '.wrangler/e2e'

const password = 'mot-de-passe-des-tests'

export const COMPTES = {
  admin: { email: 'admin@exemple.re', password, role: 'admin' },
  gerant: { email: 'gerant@exemple.re', password, role: 'gerant' },
  accueil: { email: 'accueil@exemple.re', password, role: 'accueil' },
} as const
