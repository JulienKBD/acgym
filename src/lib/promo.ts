import type { BandeauPromo } from '../payload-types'

type Reglage = Partial<Pick<BandeauPromo, 'actif' | 'texte' | 'lien' | 'debut' | 'fin'>>

/** Ce que montre le bandeau ce jour-là (« 2026-12-31 »), ou `null`. Premier et dernier jour compris. */
export function promoDuJour({ actif, texte, lien, debut, fin }: Reglage, jour: string) {
  const premier = debut?.slice(0, 10)
  const dernier = fin?.slice(0, 10)
  if (!actif || !texte) return null
  if ((premier && jour < premier) || (dernier && jour > dernier)) return null
  return { texte, lien: lien ?? undefined, fin: dernier }
}
