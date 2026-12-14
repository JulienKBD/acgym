/**
 * Vérifie un site déployé : il répond, ses protections sont en place, le back-office est fermé.
 *
 *   node scripts/verifier-en-ligne.ts https://acgym.re
 */
import { pathToFileURL } from 'node:url'

const PROTECTIONS: Record<string, RegExp> = {
  'strict-transport-security': /^max-age=63072000; includeSubDomains; preload$/,
  // Aucun script en ligne autorisé, aucun site tiers autre que Turnstile et la mesure d'audience de Cloudflare.
  'content-security-policy':
    /script-src 'self' https:\/\/challenges\.cloudflare\.com https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js;.*frame-ancestors 'none'/,
  'x-content-type-options': /^nosniff$/,
  'referrer-policy': /^strict-origin-when-cross-origin$/,
  'permissions-policy': /camera=\(\).*microphone=\(\)/,
}

/** Rend la liste des problèmes, vide si tout va bien. */
export async function verifierSite(adresse: string): Promise<string[]> {
  const problemes: string[] = []
  const demander = (chemin: string) => fetch(new URL(chemin, adresse), { redirect: 'manual' })

  const accueil = await demander('/')
  if (accueil.status !== 200) problemes.push(`/ répond ${accueil.status} au lieu de 200`)
  for (const [nom, attendu] of Object.entries(PROTECTIONS)) {
    const valeur = accueil.headers.get(nom)
    if (!valeur) problemes.push(`/ n'a pas l'en-tête ${nom}`)
    else if (!attendu.test(valeur)) problemes.push(`/ a un en-tête ${nom} inattendu : ${valeur}`)
  }

  const inconnue = await demander('/cette-page-n-existe-pas')
  if (inconnue.status !== 404) {
    problemes.push(`/cette-page-n-existe-pas répond ${inconnue.status} au lieu de 404`)
  }

  const essai = await (await demander('/essai')).text()
  if (!/<form[^>]* data-cle="[^"]+"/.test(essai)) {
    problemes.push('/essai n’a pas de clé Turnstile (TURNSTILE_CLE) : les réservations échouent')
  }

  const admin = await demander('/admin')
  const versAccess = /^https:\/\/[\w-]+\.cloudflareaccess\.com\//.test(
    admin.headers.get('location') ?? '',
  )
  if (![403, 503].includes(admin.status) && !versAccess) {
    problemes.push(`/admin répond ${admin.status} sans passer par Cloudflare Access`)
  }

  const comptes = await demander('/api/utilisateurs')
  if (comptes.status === 200) problemes.push('/api/utilisateurs répond 200 : des données fuient')

  return problemes
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const adresse = process.argv[2]
  if (!adresse) throw new Error('Usage : node scripts/verifier-en-ligne.ts <adresse du site>')
  const problemes = await verifierSite(adresse)
  for (const probleme of problemes) console.error(`KO  ${probleme}`)
  if (problemes.length) process.exitCode = 1
  else console.log(`ok  ${adresse} répond, ses protections sont en place, le back-office est fermé`)
}
