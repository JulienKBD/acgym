import type { PageDuMenu } from '../navigation'
import { BoutonEssai } from './Bouton'
import { Icone } from './Icones'
import { Monogramme } from './Logo'

export const EnTete = ({ pages }: { pages: PageDuMenu[] }) => (
  <header className="relative z-30 bg-nuit md:sticky md:top-0 md:border-b md:border-trait">
    <div className="contenu flex h-16 items-center gap-6 md:h-20 lg:gap-10">
      <a href="/" aria-label="AC GYM, accueil" className="rounded-bouton py-2">
        <Monogramme className="h-8 w-auto md:h-9" />
      </a>

      <nav aria-label="Pages du site" className="hidden md:block">
        <ul className="flex gap-4 lg:gap-8">
          {pages.map(({ href, nom }) => (
            <li key={href}>
              <a href={href} data-page className="lien-discret py-2 font-medium whitespace-nowrap">
                {nom}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <BoutonEssai
        emplacement="en-tete"
        className="ml-auto hidden min-h-12! py-2! md:inline-flex"
      />

      <details data-menu className="group ml-auto md:hidden">
        <summary className="-mr-3 flex min-h-12 cursor-pointer list-none items-center gap-2 px-3 font-medium">
          Menu
          <Icone nom="menu" className="size-6 group-open:hidden" />
          <Icone nom="fermer" className="hidden size-6 group-open:block" />
        </summary>
        <nav
          aria-label="Pages du site"
          className="absolute inset-x-0 top-16 z-20 border-y border-trait bg-nuit"
        >
          <ul className="contenu divide-y divide-trait">
            <li>
              <a href="/" data-page className="block py-4 font-titre text-petit uppercase">
                Accueil
              </a>
            </li>
            {pages.map(({ href, nom }) => (
              <li key={href}>
                <a href={href} data-page className="block py-4 font-titre text-petit uppercase">
                  {nom}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </details>
    </div>
  </header>
)
