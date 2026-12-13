import type { DefaultServerCellComponentProps } from 'payload'
import { formaterPrix } from '../../lib/prix'
import { lireTelephone } from '../../lib/telephone'

/** « 39,90 € » dans les listes, au lieu de « 39.9 ». */
export const CellulePrix = ({ cellData }: DefaultServerCellComponentProps) =>
  typeof cellData === 'number' ? formaterPrix(cellData) : null

/** Sur un téléphone, l'équipe appelle la personne d'un geste depuis la liste. */
export function CelluleTelephone({ cellData }: DefaultServerCellComponentProps) {
  const numero = lireTelephone(String(cellData ?? ''))
  return numero ? <a href={`tel:${numero}`}>{String(cellData)}</a> : null
}
