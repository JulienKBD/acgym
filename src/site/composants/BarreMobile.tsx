import type { InfosClub } from '../../payload-types'
import { lienAppel, lienItineraire } from '../navigation'
import { Icone } from './Icones'

const bouton = 'flex min-h-12 items-center justify-center gap-1.5 rounded-bouton px-2 font-semibold'

/** Toujours sous le pouce : réserver, appeler, venir. */
export function BarreMobile({ club }: { club: Partial<InfosClub> }) {
  const appel = lienAppel(club)
  const itineraire = lienItineraire(club)

  return (
    <nav
      aria-label="Accès rapide"
      className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-trait bg-nuit px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-[0.9375rem] *:flex-auto md:hidden"
    >
      <a
        href="/essai"
        data-clic="essai"
        data-emplacement="barre-mobile"
        className={`${bouton} fond-bronze border focus-visible:outline-clair`}
      >
        Essai
      </a>
      {appel && (
        <a href={appel} data-clic="appel" className={`${bouton} bg-surface`}>
          <Icone nom="telephone" className="size-5" />
          Appeler
        </a>
      )}
      {itineraire && (
        <a href={itineraire} data-clic="itineraire" className={`${bouton} bg-surface`}>
          <Icone nom="lieu" className="size-5" />
          Itinéraire
        </a>
      )}
    </nav>
  )
}
