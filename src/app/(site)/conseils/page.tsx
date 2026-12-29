import type { Metadata } from 'next'
import { preparerOuverture } from '../../../lib/ouverture'
import { HautDePage } from '../../../site/composants/HautDePage'
import { Bronze } from '../../../site/composants/Section'
import { contenuDuSite } from '../../../site/contenu'
import { categoriesRemplies, Conseils } from '../../../site/sections/Conseils'
import { Essayer } from '../../../site/sections/Essayer'

export const metadata: Metadata = {
  title: 'Conseils d’entraînement — AC GYM, L’Étang-Salé',
  description:
    'Entraînement, nutrition, récupération : les conseils de l’équipe d’AC GYM, salle de sport à L’Étang-Salé, La Réunion.',
}

export default async function PageConseils() {
  const site = await contenuDuSite()
  const [club, fermetures, articles, categories] = await Promise.all([
    site.club(),
    site.fermetures(),
    site.articles(),
    site.categories(),
  ])
  return (
    <>
      <HautDePage
        titre={
          <>
            Les <Bronze>conseils</Bronze> du club
          </>
        }
        intro={articles.length === 0 ? 'Les premiers articles arrivent bientôt.' : undefined}
      />
      <Conseils articles={articles} categories={categoriesRemplies(categories, articles)} />
      <Essayer club={club} ouverture={preparerOuverture(club.horaires ?? [], fermetures)} />
    </>
  )
}
