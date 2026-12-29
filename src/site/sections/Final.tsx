import type { InfosClub } from '../../payload-types'
import { Bouton, BoutonEssai } from '../composants/Bouton'
import { Icone } from '../composants/Icones'
import { Bronze } from '../composants/Section'
import { adresseDuClub, lienItineraire, lienWaze } from '../navigation'

/** Le point au centre de `public/plan.svg`. */
const CENTRE_DU_PLAN = { latitude: -21.273869, longitude: 55.372275 }
/** Environ 200 mètres : au-delà, le plan montrerait le mauvais quartier. */
const TOLERANCE = 0.002

const estSurLePlan = ({ latitude, longitude }: Partial<InfosClub>) =>
  Math.abs((latitude ?? 0) - CENTRE_DU_PLAN.latitude) < TOLERANCE &&
  Math.abs((longitude ?? 0) - CENTRE_DU_PLAN.longitude) < TOLERANCE

/** Le navigateur remplace le titre par l'heure qu'il est : « Il est 22h14. C'est ouvert. » */
export function Final({ club }: { club: Partial<InfosClub> }) {
  const adresse = adresseDuClub(club)
  const itineraire = lienItineraire(club)
  const waze = lienWaze(club)
  const plan = estSurLePlan(club)

  return (
    <section
      id="venir"
      aria-labelledby="titre-venir"
      className="relative isolate overflow-hidden border-t border-trait"
    >
      {plan && (
        <div className="absolute inset-x-0 top-0 -z-10 h-[calc(100svh-26rem)] min-h-56 md:left-1/4 md:h-full">
          {/* eslint-disable-next-line @next/next/no-img-element -- un SVG, sans taille à adapter */}
          <img
            src="/plan.svg"
            alt=""
            width={2400}
            height={1500}
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
          <div className="fondu-plan absolute inset-0" />
          <span className="repere-du-club absolute top-1/2 left-1/2" />
        </div>
      )}

      <div className="contenu flex min-h-[calc(100svh-4rem)] flex-col justify-end py-16 md:min-h-[min(100svh,56rem)] md:justify-center md:py-28">
        <h2 id="titre-venir" className="max-w-3xl text-geant">
          <span data-final-debut suppressHydrationWarning className="block">
            Viens quand
          </span>{' '}
          <span className="block">
            <Bronze>
              <span data-final-fin suppressHydrationWarning>
                tu veux.
              </span>
            </Bronze>
          </span>
        </h2>
        {adresse && (
          <address className="mt-5 flex items-start gap-2 text-lg not-italic">
            <Icone nom="lieu" className="mt-0.5 size-6 shrink-0" />
            {adresse}
          </address>
        )}
        <div className="mt-8 flex flex-wrap gap-3">
          <BoutonEssai emplacement="bas-de-page" />
          {itineraire && (
            <Bouton href={itineraire} secondaire className="bg-nuit" clic="itineraire">
              Itinéraire
            </Bouton>
          )}
        </div>
        {waze && (
          <p className="mt-4">
            <a
              href={waze}
              data-clic="itineraire"
              className="inline-block py-1 underline underline-offset-4"
            >
              Ouvrir dans Waze
            </a>
          </p>
        )}
      </div>

      {plan && (
        <p className="absolute right-3 bottom-2 text-xs text-discret">
          ©{' '}
          <a href="https://www.openstreetmap.org/copyright" className="underline">
            les contributeurs d’OpenStreetMap
          </a>
        </p>
      )}
    </section>
  )
}
