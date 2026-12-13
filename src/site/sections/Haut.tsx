import { resumerHoraires, type Ouverture } from '../../lib/ouverture'
import type { Accueil, InfosClub } from '../../payload-types'
import { Bouton, BoutonEssai } from '../composants/Bouton'
import { Etoile } from '../composants/Icones'
import { estAffichable, Photo } from '../composants/Photo'
import { Volt } from '../composants/Section'
import { Tubes } from '../composants/Tubes'

type Club = Partial<InfosClub>
type Props = { accueil: Partial<Accueil>; club: Club; ouverture: Ouverture }

/** La note Google, dès que le club l'a remplie. Sinon, où est la salle. */
function Confiance({ club: { noteGoogle, nombreAvis, lienAvis, ville } }: { club: Club }) {
  if (!noteGoogle || !nombreAvis) {
    return <p className="font-medium">Salle de sport à {ville ?? 'L’Étang-Salé'}, La Réunion</p>
  }
  const note = (
    <>
      <Etoile />
      <strong>{noteGoogle.toLocaleString('fr')}</strong> sur Google,{' '}
      {nombreAvis.toLocaleString('fr')} avis
    </>
  )
  const classes = 'flex items-center gap-1.5'
  return lienAvis ? (
    <a href={lienAvis} className={`${classes} underline-offset-4 hover:underline`}>
      {note}
    </a>
  ) : (
    <p className={classes}>{note}</p>
  )
}

export function Haut({ accueil, club, ouverture }: Props) {
  const { titre, titreAccent, sousTitre, photo } = accueil
  const horaires = resumerHoraires(club.horaires ?? [])
    .map(({ jours, heures }) => `${jours}, ${heures}`)
    .join('. ')

  return (
    <section aria-labelledby="titre-page" className="relative isolate overflow-hidden">
      <div
        className={`photo-club absolute inset-x-0 top-0 -z-10 aspect-square md:left-[45%] md:aspect-auto md:h-full ${estAffichable(photo) ? '' : 'sans-photo'}`}
      >
        <Photo photo={photo} tailles="(min-width: 768px) 55vw, 100vw" prioritaire decor />
        <div className="fondu-haut absolute inset-0 z-10" />
      </div>

      <div className="contenu flex min-h-[calc(100svh-8.5rem)] flex-col justify-end pt-28 pb-6 md:min-h-[min(calc(100svh-5rem),54rem)] md:pt-6 md:pb-8">
        <div className="sur-photo max-w-3xl md:my-auto">
          <Confiance club={club} />
          <h1 id="titre-page" className="mt-2 text-geant md:mt-4">
            {titre ?? 'Ta salle de sport à L’Étang-Salé'}
            {titreAccent && (
              <>
                {' '}
                <span className="block">
                  <Volt>{titreAccent}</Volt>
                </span>
              </>
            )}
          </h1>
          {sousTitre && <p className="mt-4 max-w-xl text-clair md:text-lg">{sousTitre}</p>}
          <div className="mt-5 flex flex-wrap items-center gap-x-3 sm:gap-y-3 md:mt-8">
            <BoutonEssai emplacement="haut-de-page" />
            <Bouton
              href="/formules"
              secondaire
              className="max-sm:min-h-11 max-sm:border-transparent max-sm:py-2 max-sm:underline max-sm:underline-offset-4"
            >
              Voir les formules
            </Bouton>
          </div>
        </div>

        {horaires && (
          <div className="mt-3 sm:mt-6 md:mt-8">
            <Tubes ouverture={ouverture} />
            <p data-etat suppressHydrationWarning className="mt-1 text-[0.9375rem] font-medium">
              {`${horaires}.`}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
