import type { Ouverture } from '../../lib/ouverture'
import type { InfosClub } from '../../payload-types'
import { BoutonEssai } from '../composants/Bouton'
import { HeuresDuClub } from '../composants/HeuresDuClub'
import { Section, Volt } from '../composants/Section'

/** La fin de toutes les pages, sauf l'accueil. */
export const Essayer = ({
  club,
  ouverture,
}: {
  club: Partial<InfosClub>
  ouverture: Ouverture
}) => (
  <Section
    id="essayer"
    className="border-t border-trait"
    titre={
      <>
        Commence par <Volt>essayer</Volt>
      </>
    }
    intro="Ta première séance est gratuite. Tu choisis ton créneau en ligne, il est confirmé tout de suite."
  >
    <BoutonEssai emplacement="bas-de-page" />
    <HeuresDuClub club={club} ouverture={ouverture} className="mt-12" />
  </Section>
)
