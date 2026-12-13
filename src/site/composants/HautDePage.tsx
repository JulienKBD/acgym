import type { ReactNode } from 'react'

/** Le haut de toutes les pages, sauf l'accueil. */
export const HautDePage = ({ titre, intro }: { titre: ReactNode; intro?: ReactNode }) => (
  <div className="contenu pt-10 md:pt-20">
    <h1 className="text-geant">{titre}</h1>
    {intro && <p className="mt-3 max-w-2xl text-lg text-discret md:text-xl">{intro}</p>}
  </div>
)
