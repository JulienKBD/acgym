import type { Metadata } from 'next'
import { preparerOuverture } from '../../../lib/ouverture'
import { difference, formaterPrix } from '../../../lib/prix'
import type { Formule } from '../../../payload-types'
import { BoutonEssai } from '../../../site/composants/Bouton'
import { CarteAvis } from '../../../site/composants/CarteAvis'
import { CarteFormule } from '../../../site/composants/CarteFormule'
import { HautDePage } from '../../../site/composants/HautDePage'
import { Section, Bronze } from '../../../site/composants/Section'
import { contenuDuSite } from '../../../site/contenu'
import { Essayer } from '../../../site/sections/Essayer'
import { Questions } from '../../../site/sections/Questions'

const AVIS_PRES_DES_PRIX = 3

export async function generateMetadata(): Promise<Metadata> {
  const abonnements = (await (await contenuDuSite()).formules()).filter(
    ({ unite }) => unite === 'mois',
  )
  return {
    title: 'Formules et prix — AC GYM, L’Étang-Salé',
    description: `Les prix de la salle de sport AC GYM, à L’Étang-Salé.${direLeMeilleurPrix(abonnements)} Première séance gratuite.`,
  }
}

/** « À partir de » ne dit pas tout : le prix avec parrainage est annoncé avec sa condition. */
function direLeMeilleurPrix(abonnements: Formule[]): string {
  const [meilleur] = abonnements
    .flatMap(({ prix, prixParrainage }) => [
      { prix, condition: '' },
      ...(typeof prixParrainage === 'number'
        ? [{ prix: prixParrainage, condition: ' avec parrainage' }]
        : []),
    ])
    .sort((a, b) => a.prix - b.prix)
  return meilleur
    ? ` Abonnement à partir de ${formaterPrix(meilleur.prix)} par mois${meilleur.condition}.`
    : ''
}

/** « 10 € de moins par mois que la formule Sans engagement », si les prix du club le disent. */
function argument(formule: Formule, formules: Formule[]): string | undefined {
  if (formule.engagement !== 'annuel') return
  const libre = formules.find(({ engagement }) => engagement === 'sans')
  const ecart = libre ? difference(libre.prix, formule.prix) : 0
  return ecart > 0
    ? `${formaterPrix(ecart)} de moins par mois que la formule ${libre!.nom}`
    : undefined
}

export default async function Formules() {
  const site = await contenuDuSite()
  const [club, fermetures, formules, avis, questions] = await Promise.all([
    site.club(),
    site.fermetures(),
    site.formules(),
    site.avis(),
    site.questions('formules'),
  ])
  const abonnements = formules.filter(({ unite }) => unite === 'mois')
  const passages = formules.filter(({ unite }) => unite === 'semaine' || unite === 'seance')
  const frais = formules.filter(({ unite }) => unite === 'unique')
  const parrainees = abonnements.filter(({ prixParrainage }) => typeof prixParrainage === 'number')

  return (
    <>
      <HautDePage
        titre={
          <>
            Des prix <Bronze>clairs.</Bronze>
          </>
        }
        intro="Tu commences par un essai gratuit. Ensuite, tu choisis."
      />

      {abonnements.length > 0 && (
        <section aria-labelledby="titre-abonnements" className="py-10 md:py-14">
          <div className="contenu">
            <h2 id="titre-abonnements" className="sr-only">
              Les abonnements
            </h2>
            <ul className="grid gap-4 md:grid-cols-[repeat(auto-fit,minmax(20rem,1fr))] md:gap-6">
              {abonnements.map((formule) => (
                <CarteFormule
                  key={formule.id}
                  formule={formule}
                  argument={argument(formule, abonnements)}
                />
              ))}
            </ul>

            {frais.map(({ id, nom, prix, conditions }) => (
              <div
                key={id}
                className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1 rounded-carte border border-trait px-6 py-5 md:mt-6 md:px-10"
              >
                <h3 className="font-texte text-lg font-semibold normal-case">{nom}</h3>
                <p className="font-titre text-petit">{formaterPrix(prix)}</p>
                {conditions && <p className="text-discret">{conditions}</p>}
              </div>
            ))}
            <BoutonEssai emplacement="formules" className="mt-8" />
          </div>
        </section>
      )}

      {avis.length > 0 && (
        <section aria-label="Avis des membres" className="contenu pb-14 md:pb-20">
          <ul className="grid gap-4 md:grid-cols-[repeat(auto-fit,minmax(18rem,1fr))] md:gap-6">
            {avis.slice(0, AVIS_PRES_DES_PRIX).map((un) => (
              <li key={un.id}>
                <CarteAvis avis={un} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {parrainees.map(({ id, nom, prix, prixParrainage }) => (
        <section key={id} aria-label="Parrainage" className="bg-surface">
          <div className="contenu grid items-center gap-x-16 gap-y-4 py-14 md:grid-cols-[auto_1fr] md:py-20">
            <p className="font-titre text-geant leading-none whitespace-nowrap">
              −{formaterPrix(difference(prix, prixParrainage!))}
            </p>
            <div>
              <h2 className="text-moyen">
                par mois avec un <Bronze>parrain</Bronze>
              </h2>
              <p className="mt-2 max-w-xl text-lg text-discret">
                Un membre du club te parraine ? Ta formule {nom} passe de {formaterPrix(prix)} à{' '}
                <strong className="font-semibold text-clair">
                  {formaterPrix(prixParrainage!)}
                </strong>{' '}
                par mois.
              </p>
            </div>
          </div>
        </section>
      ))}

      {passages.length > 0 && (
        <Section
          id="passage"
          titre={
            <>
              Juste de <Bronze>passage</Bronze> ?
            </>
          }
          intro="Une séance ou une semaine, sans abonnement."
        >
          <ul className="grid gap-4 md:grid-cols-[repeat(auto-fit,minmax(20rem,1fr))] md:gap-6">
            {passages.map((formule) => (
              <CarteFormule key={formule.id} formule={formule} discrete />
            ))}
          </ul>
          <BoutonEssai emplacement="formules" className="mt-8" />
        </Section>
      )}

      {questions.length > 0 && <Questions questions={questions} />}
      <Essayer club={club} ouverture={preparerOuverture(club.horaires ?? [], fermetures)} />
    </>
  )
}
