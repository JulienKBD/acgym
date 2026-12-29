import type { Accueil } from '../../payload-types'
import { BoutonEssai } from '../composants/Bouton'
import { Section, Bronze } from '../composants/Section'

export const Objectifs = ({ objectifs }: { objectifs: NonNullable<Accueil['objectifs']> }) => (
  <Section
    id="objectif"
    titre={
      <>
        Ton <Bronze>objectif</Bronze>
      </>
    }
  >
    <ul className="border-b border-trait">
      {objectifs.map(({ titre, texte }) => (
        <li
          key={titre}
          className="grid items-center gap-x-12 gap-y-2 border-t border-trait py-6 lg:grid-cols-[1fr_26rem] lg:py-8"
        >
          <h3 className="text-moyen lg:text-grand">{titre}</h3>
          <p className="max-w-prose text-discret lg:text-lg">{texte}</p>
        </li>
      ))}
    </ul>
    <BoutonEssai emplacement="objectifs" className="mt-10" />
  </Section>
)
