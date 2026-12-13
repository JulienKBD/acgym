import { formaterPrix, UNITES } from '../../lib/prix'
import type { Formule } from '../../payload-types'

type Tarif = Pick<Formule, 'prix' | 'prixParrainage' | 'unite'>

/** Le meilleur prix d'abord, et toujours sa condition juste à côté. */
export function Prix({
  formule,
  grand,
  className,
}: {
  formule: Tarif
  grand?: boolean
  className?: string
}) {
  const { prix, prixParrainage, unite } = formule
  const parraine = typeof prixParrainage === 'number'

  return (
    <div className={className}>
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className={`font-titre whitespace-nowrap ${grand ? 'text-geant' : 'text-moyen'}`}>
          {formaterPrix(parraine ? prixParrainage : prix)}
        </span>
        <span className="text-discret">
          {UNITES[unite]}
          {parraine && ' avec parrainage'}
        </span>
      </p>
      {parraine && (
        <p>
          <strong className="font-semibold">
            {formaterPrix(prix)} {UNITES[unite]}
          </strong>{' '}
          <span className="text-discret">sans parrainage</span>
        </p>
      )}
    </div>
  )
}
