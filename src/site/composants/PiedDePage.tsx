import { resumerHoraires } from '../../lib/ouverture'
import type { InfosClub } from '../../payload-types'
import { lienAppel, lienItineraire, type PageDuMenu } from '../navigation'
import { Monogramme } from './Logo'

const lien = 'lien-discret inline-block py-1'

export function PiedDePage({ club, pages }: { club: Partial<InfosClub>; pages: PageDuMenu[] }) {
  const { rue, codePostal, ville, telephone, email, facebook, instagram, horaires } = club
  const appel = lienAppel(club)
  const itineraire = lienItineraire(club)
  const reseaux = [
    { nom: 'Facebook', adresse: facebook },
    { nom: 'Instagram', adresse: instagram },
  ].filter(({ adresse }) => adresse)

  return (
    <footer className="border-t border-trait pt-14 pb-28 md:pb-14">
      <div className="contenu grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1fr]">
        <div>
          <Monogramme className="h-12 w-auto" />
          <p className="mt-4 max-w-xs text-discret">
            Anabolic Concept Gym, la salle de sport de L’Étang-Salé.
          </p>
        </div>

        <div>
          <h2 className="titre-de-colonne">Horaires</h2>
          <dl className="text-discret">
            {resumerHoraires(horaires ?? []).map(({ jours, heures }) => (
              <div key={heures}>
                <dt className="inline">{jours}</dt> <dd className="inline text-clair">{heures}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div>
          <h2 className="titre-de-colonne">Venir ou appeler</h2>
          {rue && (
            <address className="text-discret not-italic">
              {rue}
              <br />
              {codePostal} {ville}
            </address>
          )}
          <ul className="mt-2">
            {itineraire && (
              <li>
                <a href={itineraire} data-clic="itineraire" className={lien}>
                  Itinéraire
                </a>
              </li>
            )}
            {appel && (
              <li>
                <a href={appel} data-clic="appel" className={lien}>
                  {telephone}
                </a>
              </li>
            )}
            {email && (
              <li>
                <a href={`mailto:${email}`} className={lien}>
                  {email}
                </a>
              </li>
            )}
          </ul>
        </div>

        <div>
          <h2 className="titre-de-colonne">Le club</h2>
          <ul>
            {[...pages, { href: '/essai', nom: 'Séance d’essai gratuite' }].map(({ href, nom }) => (
              <li key={href}>
                <a href={href} className={lien}>
                  {nom}
                </a>
              </li>
            ))}
            {reseaux.map(({ nom, adresse }) => (
              <li key={nom}>
                <a href={adresse!} className={lien}>
                  {nom}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <ul className="contenu mt-10 flex flex-wrap gap-x-6 text-discret">
        <li>
          <a href="/mentions-legales" className={lien}>
            Mentions légales
          </a>
        </li>
        <li>
          <a href="/confidentialite" className={lien}>
            Tes données
          </a>
        </li>
      </ul>
    </footer>
  )
}
