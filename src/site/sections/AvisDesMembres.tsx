import type { Avis } from '../../payload-types'
import { BoutonEssai } from '../composants/Bouton'
import { CarteAvis } from '../composants/CarteAvis'
import { Section, Bronze } from '../composants/Section'

/** Une bande à faire défiler, sans script. */
export const AvisDesMembres = ({ avis }: { avis: Avis[] }) => (
  <Section
    id="avis"
    titre={
      <>
        Ils <Bronze>s’entraînent</Bronze> ici
      </>
    }
  >
    <div
      role="region"
      aria-label="Avis des membres"
      tabIndex={0}
      className="bande -mx-(--marge) overflow-x-auto px-(--marge)"
    >
      <ul className="flex w-max gap-4 md:gap-6">
        {avis.map((un) => (
          <li key={un.id} className="w-[min(80vw,24rem)]">
            <CarteAvis avis={un} />
          </li>
        ))}
      </ul>
    </div>
    <BoutonEssai emplacement="avis" className="mt-10" />
  </Section>
)
