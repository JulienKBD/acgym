import type { promoDuJour } from '../../lib/promo'

/** Une ligne en haut de toutes les pages. `src/navigateur/site.ts` la retire après le dernier jour. */
export function Promo({ promo }: { promo: ReturnType<typeof promoDuJour> }) {
  if (!promo) return null
  const { texte, lien, fin } = promo
  return (
    <aside
      aria-label="En ce moment"
      data-dernier-jour={fin}
      className="bg-clair text-center font-semibold text-nuit"
    >
      {lien ? (
        <a
          href={lien}
          className="block px-5 py-2.5 underline underline-offset-4 focus-visible:-outline-offset-4 focus-visible:outline-nuit"
        >
          {texte}
        </a>
      ) : (
        <p className="px-5 py-2.5">{texte}</p>
      )}
    </aside>
  )
}
