import type { ReactNode } from 'react'
import type { InfosClub } from '../../payload-types'

type Props = {
  /** Nom de l'action : /actions/<nom>. Sert aussi de repère au script de la page. */
  action: 'reserver' | 'contact'
  club: Partial<InfosClub>
  bouton: string
  children: ReactNode
}

/** Le cadre commun : protections contre les robots, message d'échec, bouton. Voir `src/formulaires`. */
export const Formulaire = ({ action, club, bouton, children }: Props) => (
  <form
    method="post"
    action={`/actions/${action}`}
    data-cle={process.env.TURNSTILE_CLE || undefined}
    data-telephone={club.telephone}
    className="grid gap-8"
  >
    {children}

    {/* Champ piège : invisible, hors du clavier et des lecteurs d'écran. */}
    <div aria-hidden="true" className="hidden">
      <label htmlFor="site">Ne remplis pas ce champ</label>
      <input id="site" name="site" tabIndex={-1} autoComplete="off" />
    </div>

    <div>
      <div data-robots />
      <p data-message role="alert" className="erreur mb-4 text-lg empty:hidden" />
      <button type="submit" disabled className="bouton bouton-principal">
        {bouton}
      </button>
    </div>
  </form>
)

export const Erreur = ({ champ }: { champ: string }) => (
  <p id={`erreur-${champ}`} className="erreur mt-1.5 empty:hidden" />
)

export const Champ = ({
  nom,
  libelle,
  facultatif,
  children,
}: {
  nom: string
  libelle: string
  facultatif?: boolean
  children: ReactNode
}) => (
  <div>
    <label htmlFor={nom} className="mb-1.5 block font-semibold">
      {libelle} {facultatif && <span className="font-normal text-discret">(facultatif)</span>}
    </label>
    {children}
    <Erreur champ={nom} />
  </div>
)
