import type { Accueil, InfosClub } from '../../payload-types'

type Props = { chiffres: Accueil['chiffres']; club: Partial<InfosClub> }

export function Chiffres({ chiffres, club: { noteGoogle, nombreAvis } }: Props) {
  const lignes = [...(chiffres ?? [])].map(({ valeur, libelle }) => ({ valeur, libelle }))
  if (noteGoogle && nombreAvis) {
    lignes.push({
      valeur: `${noteGoogle.toLocaleString('fr')}/5`,
      libelle: `sur Google, ${nombreAvis.toLocaleString('fr')} avis`,
    })
  }
  if (lignes.length === 0) return null

  return (
    <section aria-label="Le club en chiffres" className="border-y border-trait">
      <dl className="contenu divide-y divide-trait md:flex md:divide-x md:divide-y-0">
        {lignes.map(({ valeur, libelle }) => (
          <div
            key={libelle}
            className="flex flex-row-reverse items-baseline justify-end gap-4 py-4 md:flex-1 md:flex-col-reverse md:items-start md:gap-1 md:px-8 md:py-10 md:first:pl-0 md:last:pr-0"
          >
            <dt className="text-discret">{libelle}</dt>
            <dd className="w-28 shrink-0 font-titre text-moyen leading-tight whitespace-nowrap md:w-auto lg:text-grand">
              {valeur}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
