import type { Formule } from '../../payload-types'
import { Icone } from './Icones'
import { Prix } from './Prix'

const ENGAGEMENTS = { annuel: 'un an', sans: 'aucun', 'sans-objet': undefined } as const

type Props = {
  formule: Formule
  /** Un fait qui aide à choisir, calculé à partir des prix du club. */
  argument?: string
  /** Prix moins grand, pour ce qui n'est pas un abonnement. */
  discrete?: boolean
}

/**
 * Nom, prix, engagement, contenu : les mêmes lignes dans chaque carte, alignées d'une carte à l'autre
 * (`grid-rows-subgrid`). On compare en lisant à l'horizontale.
 */
export function CarteFormule({ formule, argument, discrete }: Props) {
  const { nom, badge, miseEnAvant, avantages, conditions } = formule
  const engagement = ENGAGEMENTS[formule.engagement]

  return (
    <li
      className={`row-span-4 grid grid-rows-subgrid content-start gap-y-5 rounded-carte border p-6 md:p-10 ${
        miseEnAvant ? 'border-clair bg-surface' : 'border-trait'
      }`}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h3 className="text-petit">{nom}</h3>
        {badge && (
          <p className="rounded-full border border-[#52525b] px-3 py-0.5 text-[0.9375rem]">
            {badge}
          </p>
        )}
      </div>

      <Prix formule={formule} grand={!discrete} />

      <div>
        {engagement && (
          <p>
            <span className="text-discret">Engagement :</span> {engagement}
          </p>
        )}
        {argument && <p>{argument}</p>}
      </div>

      <div className="border-t border-trait pt-5">
        <ul className="grid gap-2">
          {avantages?.map(({ id, texte }) => (
            <li key={id} className="flex gap-2">
              <Icone nom="coche" className="mt-0.5 size-5 shrink-0" />
              {texte}
            </li>
          ))}
        </ul>
        {conditions && <p className="mt-4 text-[0.9375rem] text-discret">{conditions}</p>}
      </div>
    </li>
  )
}
