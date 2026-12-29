import type { Coach } from '../../payload-types'
import { BoutonEssai } from '../composants/Bouton'
import { estAffichable, Photo } from '../composants/Photo'
import { Section, Bronze } from '../composants/Section'

export const Equipe = ({ coachs }: { coachs: Coach[] }) => (
  <Section
    id="equipe"
    titre={
      <>
        L’<Bronze>équipe</Bronze>
      </>
    }
  >
    <ul
      className={`grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-6 ${
        coachs.length % 4 === 0 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
      }`}
    >
      {coachs.map(({ id, nom, photo, specialites, bio }) => (
        <li key={id}>
          <div
            className={`photo-club aspect-4/5 rounded-carte ${estAffichable(photo) ? '' : 'sans-photo'}`}
          >
            <Photo photo={photo} tailles="(min-width: 1024px) 33vw, 50vw" />
          </div>
          <h3 className="mt-4 text-petit">{nom}</h3>
          {specialites && specialites.length > 0 && <p>{specialites.join(', ')}</p>}
          {bio && <p className="mt-1 text-discret">{bio}</p>}
        </li>
      ))}
    </ul>
    <BoutonEssai emplacement="equipe" className="mt-10" />
  </Section>
)
