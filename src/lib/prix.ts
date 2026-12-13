const euros = (decimales: number) =>
  new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: decimales,
  })
const ronds = euros(0)
const precis = euros(2)

/** 34.9 → « 34,90 € », 25 → « 25 € ». */
export const formaterPrix = (prix: number) =>
  Number.isInteger(prix) ? ronds.format(prix) : precis.format(prix)

/** Ce qui suit le prix. */
export const UNITES = {
  mois: '/ mois',
  semaine: '/ semaine',
  seance: '/ séance',
  unique: 'une seule fois',
} as const

export type Unite = keyof typeof UNITES

/** 49,90 − 39,90 = 10, et pas 9,999999. */
export const difference = (plus: number, moins: number) => Math.round((plus - moins) * 100) / 100
