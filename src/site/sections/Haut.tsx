import type { Ouverture } from '../../lib/ouverture'
import type { Accueil, InfosClub } from '../../payload-types'
import { Bouton, BoutonEssai } from '../composants/Bouton'
import { HeuresDuClub } from '../composants/HeuresDuClub'
import { Etoile } from '../composants/Icones'
import { estAffichable, Photo } from '../composants/Photo'
import { Bronze } from '../composants/Section'

type Club = Partial<InfosClub>
type Props = { accueil: Partial<Accueil>; club: Club; ouverture: Ouverture }

/** La note Google, dès que le club l'a remplie. Sinon, où est la salle. */
function Confiance({ club: { noteGoogle, nombreAvis, lienAvis, ville } }: { club: Club }) {
  if (!noteGoogle || !nombreAvis) {
    return (
      <p className="font-medium max-sm:text-[0.9375rem]">
        Salle de sport à {ville ?? 'L’Étang-Salé'}, La Réunion
      </p>
    )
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

  return (
    <section aria-labelledby="titre-page" className="relative isolate overflow-hidden">
      <div
        className={`photo-club absolute inset-x-0 top-0 -z-10 aspect-square md:left-[45%] md:aspect-auto md:h-full ${estAffichable(photo) ? '' : 'sans-photo'}`}
      >
        <Photo photo={photo} tailles="(min-width: 768px) 55vw, 100vw" prioritaire decor />
        <div className="fondu-haut absolute inset-0 z-10" />
      </div>

      {/* Sur un petit téléphone, la photo cède sa place : le bouton doit se voir sans défiler. */}
      <div className="contenu flex min-h-[calc(100svh-var(--au-dessus)-4.5rem)] flex-col justify-end pt-[clamp(0.75rem,100svh-var(--au-dessus)-27rem,7rem)] pb-6 md:min-h-[min(calc(100svh-var(--au-dessus)),54rem)] md:pt-6 md:pb-8">
        <div className="sur-photo max-w-3xl md:my-auto">
          <Confiance club={club} />
          <h1 id="titre-page" className="mt-2 text-geant md:mt-3">
            {titre ?? 'Ta salle de sport à L’Étang-Salé'}
            {titreAccent && (
              <>
                {' '}
                <span className="block">
                  <Bronze>{titreAccent}</Bronze>
                </span>
              </>
            )}
          </h1>
          {sousTitre && <p className="mt-4 max-w-xl text-clair md:text-lg">{sousTitre}</p>}
          <div className="mt-5 flex flex-wrap items-center gap-x-3 sm:gap-y-3 md:mt-6">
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

        <HeuresDuClub club={club} ouverture={ouverture} className="mt-3 sm:mt-6 md:mt-8" />
      </div>
    </section>
  )
}
