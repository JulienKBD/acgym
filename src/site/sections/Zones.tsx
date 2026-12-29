import type { LaSalle } from '../../payload-types'
import { BoutonEssai } from '../composants/Bouton'
import { estAffichable, Photo } from '../composants/Photo'
import { Section, Bronze } from '../composants/Section'

const SUR_L_ACCUEIL = 3

/** Une grande photo et deux plus petites : la première zone de la liste du club passe en grand. */
export function Zones({ zones }: { zones: NonNullable<LaSalle['zones']> }) {
  const choisies = zones.slice(0, SUR_L_ACCUEIL)
  const troisZones = choisies.length === SUR_L_ACCUEIL

  return (
    <Section
      id="zones"
      titre={
        <>
          Choisis ta <Bronze>zone</Bronze>
        </>
      }
    >
      <ul className={`grid gap-4 md:grid-cols-2 md:gap-6 ${troisZones ? 'md:grid-rows-2' : ''}`}>
        {choisies.map(({ nom, description, photo }, rang) => (
          <li
            key={nom}
            className={`photo-club relative flex min-h-64 items-end rounded-carte md:min-h-80 ${
              estAffichable(photo) ? '' : 'sans-photo'
            } ${troisZones && rang === 0 ? 'md:row-span-2' : ''}`}
          >
            <div className="absolute inset-0">
              <Photo photo={photo} tailles="(min-width: 768px) 50vw, 100vw" decor />
            </div>
            <div className="fondu-bas absolute inset-0 z-10" />
            <div className="sur-photo relative z-20 p-6 md:p-8">
              <h3 className="text-moyen">{nom}</h3>
              {description && <p className="mt-2 max-w-sm">{description}</p>}
            </div>
          </li>
        ))}
      </ul>
      <BoutonEssai emplacement="zones" className="mt-10" />
    </Section>
  )
}
