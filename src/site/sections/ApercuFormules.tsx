import type { Formule } from '../../payload-types'
import { Bouton, BoutonEssai } from '../composants/Bouton'
import { Icone } from '../composants/Icones'
import { Prix } from '../composants/Prix'
import { Section, Bronze } from '../composants/Section'

/** La formule que le club met en avant en grand, les autres en lignes. */
export function ApercuFormules({ formules }: { formules: Formule[] }) {
  const vedette = formules.find(({ miseEnAvant }) => miseEnAvant) ?? formules[0]
  if (!vedette) return null
  const autres = formules.filter((formule) => formule !== vedette)

  return (
    <Section
      id="formules"
      titre={
        <>
          Les <Bronze>formules</Bronze>
        </>
      }
    >
      <div className="grid gap-x-14 gap-y-8 lg:grid-cols-[1.15fr_1fr]">
        <article className="rounded-carte border border-[#52525b] bg-surface p-6 md:p-10">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h3 className="text-petit">{vedette.nom}</h3>
            {vedette.badge && (
              <p className="rounded-full border border-[#52525b] px-3 py-0.5 text-[0.9375rem]">
                {vedette.badge}
              </p>
            )}
          </div>
          <div className="mt-4">
            <Prix formule={vedette} grand />
          </div>
          <ul className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {vedette.avantages?.map(({ id, texte }) => (
              <li key={id} className="flex gap-2">
                <Icone nom="coche" className="mt-0.5 size-5 shrink-0" />
                {texte}
              </li>
            ))}
          </ul>
        </article>

        <ul className="self-center">
          {autres.map((formule) => (
            <li
              key={formule.id}
              className="flex items-baseline justify-between gap-5 border-t border-trait py-4 first:border-t-0"
            >
              <h3 className="font-texte text-lg font-semibold normal-case">{formule.nom}</h3>
              <Prix formule={formule} className="text-right *:justify-end" />
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-10 flex flex-wrap gap-3">
        <BoutonEssai emplacement="formules" />
        <Bouton href="/formules" secondaire>
          Voir le détail des formules
        </Bouton>
      </div>
    </Section>
  )
}
