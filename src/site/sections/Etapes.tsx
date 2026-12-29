import type { Accueil } from '../../payload-types'
import { BoutonEssai } from '../composants/Bouton'
import { Section, Bronze } from '../composants/Section'

export const Etapes = ({ etapes }: { etapes: NonNullable<Accueil['etapes']> }) => (
  <Section
    id="comment"
    titre={
      <>
        Comment ça <Bronze>marche</Bronze>
      </>
    }
  >
    <ol className="grid gap-x-10 gap-y-8 md:grid-cols-3">
      {etapes.map(({ titre, texte }, rang) => (
        <li key={titre} className="grid grid-cols-[4.5rem_1fr] md:block">
          <span aria-hidden="true" className="chiffre-creux">
            {rang + 1}
          </span>
          <div>
            <h3 className="text-petit md:mt-4">{titre}</h3>
            <p className="mt-2 text-discret">{texte}</p>
          </div>
        </li>
      ))}
    </ol>
    <BoutonEssai emplacement="etapes" className="mt-10" />
  </Section>
)
