/**
 * Le créneau réservé, gardé dans l'onglet pour la page de remerciement. Certains navigateurs
 * interdisent ce stockage : la réservation est faite quand même, la page reste juste moins précise.
 */
const CLE = 'essai'

export function retenirLeCreneau(creneau: string) {
  try {
    sessionStorage.setItem(CLE, creneau)
  } catch {}
}

export function creneauRetenu(): string | null {
  try {
    return sessionStorage.getItem(CLE)
  } catch {
    return null
  }
}
