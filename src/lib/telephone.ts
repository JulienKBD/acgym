/** La Réunion et Mayotte, sans le premier zéro. */
const OCEAN_INDIEN = /^(?:262|263|269|639|692|693)\d{6}$/
const MOBILE_DE_METROPOLE = /^[67]\d{8}$/

/** Comprend les écritures courantes et les range au format international, ou rend `null`. */
export function lireTelephone(saisie: string): string | null {
  const chiffres = saisie.replace(/\(0\)/, '').replace(/[\s.\-/]/g, '')
  const [, prefixe, numero] = /^(\+262|00262|\+33|0033|0)(\d{9})$/.exec(chiffres) ?? []
  if (!prefixe || !numero) return null

  const local = prefixe === '0'
  if ((local || prefixe.endsWith('262')) && OCEAN_INDIEN.test(numero)) return `+262${numero}`
  if ((local || prefixe.endsWith('33')) && MOBILE_DE_METROPOLE.test(numero)) return `+33${numero}`
  return null
}

/** +262692123456 → « 0692 12 34 56 », +33612345678 → « 06 12 34 56 78 ». */
export function afficherTelephone(international: string): string {
  const [, indicatif, numero = ''] = /^\+(262|33)(\d{9})$/.exec(international) ?? []
  if (!indicatif) return international
  return indicatif === '262'
    ? `0${numero}`.replace(/^(\d{4})(\d{2})(\d{2})(\d{2})$/, '$1 $2 $3 $4')
    : `0${numero}`.replace(/(\d{2})(?=\d)/g, '$1 ')
}
