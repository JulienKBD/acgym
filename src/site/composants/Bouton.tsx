import type { ReactNode } from 'react'

/** Où se trouve le bouton sur la page : compté par les statistiques du club. */
export type Emplacement =
  | 'en-tete'
  | 'haut-de-page'
  | 'objectifs'
  | 'zones'
  | 'etapes'
  | 'avis'
  | 'formules'
  | 'equipe'
  | 'questions'
  | 'bas-de-page'
  | 'barre-mobile'

type Props = {
  href: string
  children: ReactNode
  secondaire?: boolean
  /** Ce que comptent les statistiques du club. */
  clic?: 'appel' | 'itineraire'
  className?: string
}

export const Bouton = ({ href, children, secondaire, clic, className = '' }: Props) => (
  <a
    href={href}
    data-clic={clic}
    className={`bouton ${secondaire ? 'bouton-secondaire' : 'bouton-principal'} ${className}`}
  >
    {children}
  </a>
)

/** Le seul bouton principal du site : il porte partout les mêmes mots. */
export const BoutonEssai = ({
  emplacement,
  className = '',
}: {
  emplacement: Emplacement
  className?: string
}) => (
  <a
    href="/essai"
    data-clic="essai"
    data-emplacement={emplacement}
    className={`bouton bouton-principal ${className}`}
  >
    Réserver mon essai gratuit
  </a>
)
