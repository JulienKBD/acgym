import type { Metadata } from 'next'
import { BoutonEssai } from '../../../site/composants/Bouton'
import { HautDePage } from '../../../site/composants/HautDePage'
import { Bronze } from '../../../site/composants/Section'
import { contenuDuSite } from '../../../site/contenu'

export const metadata: Metadata = { title: 'Page introuvable — AC GYM' }

/** Affichée par la porte pour toute adresse inconnue, avec le statut 404 (`src/porte/requete.ts`). */
export default async function Introuvable() {
  const pages = await (await contenuDuSite()).pagesDuMenu()
  return (
    <>
      <HautDePage
        titre={
          <>
            Pas de <Bronze>page</Bronze> ici
          </>
        }
        intro="Elle a changé d’adresse, ou n’a jamais existé. La salle, elle, n’a pas bougé."
      />
      <div className="contenu pt-8 pb-24">
        <BoutonEssai emplacement="page-introuvable" />
        <h2 className="mt-14 text-petit">Tu cherchais peut-être</h2>
        <ul className="mt-3 max-w-xl divide-y divide-trait border-y border-trait">
          {[{ href: '/', nom: 'Accueil' }, ...pages].map(({ href, nom }) => (
            <li key={href}>
              <a href={href} className="lien-discret block py-4 text-lg font-semibold">
                {nom}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
