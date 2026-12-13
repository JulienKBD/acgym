import { resumerHoraires, type Ouverture } from '../../lib/ouverture'
import type { InfosClub } from '../../payload-types'
import { Tubes } from './Tubes'

type Props = { club: Partial<InfosClub>; ouverture: Ouverture; className?: string }

/** Les tubes, et la phrase qui dit la même chose. Le navigateur la remplace par « Ouvert… ». */
export function HeuresDuClub({ club, ouverture, className }: Props) {
  const horaires = resumerHoraires(club.horaires ?? [])
  if (horaires.length === 0) return null
  return (
    <div className={className}>
      <Tubes ouverture={ouverture} />
      <p data-etat suppressHydrationWarning className="mt-1 text-[0.9375rem] font-medium">
        {`${horaires.map(({ jours, heures }) => `${jours}, ${heures}`).join('. ')}.`}
      </p>
    </div>
  )
}
