import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { OBJECTIFS } from '../../../essai/objectifs'
import { resumerHoraires } from '../../../lib/ouverture'
import manifeste from '../../../navigateur/manifeste.json'
import { CarteAvis } from '../../../site/composants/CarteAvis'
import { HautDePage } from '../../../site/composants/HautDePage'
import { Icone } from '../../../site/composants/Icones'
import { Volt } from '../../../site/composants/Section'
import { contenuDuSite } from '../../../site/contenu'
import { adresseDuClub, lienAppel } from '../../../site/navigation'
import { Questions } from '../../../site/sections/Questions'

const AVIS_PRES_DU_FORMULAIRE = 2

export const metadata: Metadata = {
  title: 'Réserver un essai gratuit — AC GYM, L’Étang-Salé',
  description:
    'Choisis ton créneau et viens essayer la salle de sport AC GYM, à L’Étang-Salé. Gratuit, sans engagement, confirmé tout de suite.',
}

export default async function Essai() {
  const site = await contenuDuSite()
  const [club, avis, questions, aApporter] = await Promise.all([
    site.club(),
    site.avis(),
    site.questions('essai'),
    site.aApporter(),
  ])
  const adresse = adresseDuClub(club)
  const appel = lienAppel(club)
  const horaires = resumerHoraires(club.horaires ?? [])

  return (
    <>
      <HautDePage
        titre={
          <>
            Ton essai <Volt>gratuit</Volt>
          </>
        }
        intro="Sans engagement. Choisis ton créneau, il est confirmé tout de suite."
      />

      <div className="contenu grid gap-x-16 gap-y-14 py-8 md:py-12 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <noscript>
            <p className="mb-8 rounded-carte border border-trait p-6 text-lg">
              Pour réserver, appelle-nous{' '}
              {appel && (
                <>
                  au{' '}
                  <a href={appel} data-clic="appel" className="font-semibold underline">
                    {club.telephone}
                  </a>
                </>
              )}
              . Le formulaire a besoin de JavaScript.
            </p>
          </noscript>

          <form
            method="post"
            action="/actions/reserver"
            data-essai
            data-cle={process.env.TURNSTILE_CLE || undefined}
            data-telephone={club.telephone}
            className="grid gap-8"
          >
            <fieldset aria-describedby="erreur-creneau" className="min-w-0">
              <legend className="text-petit font-titre uppercase">Quand viens-tu ?</legend>
              {/* La hauteur est retenue d'avance : rien ne bouge quand les créneaux arrivent. */}
              <div data-creneaux className="mt-4 min-h-[27rem] sm:min-h-[16rem]">
                <p data-attente className="text-discret">
                  Je cherche les créneaux libres…
                </p>
                <div data-jours role="group" aria-label="Jour" className="choix-en-grille" />
                <button
                  type="button"
                  data-plus-de-jours
                  hidden
                  className="mt-2 min-h-11 font-semibold underline underline-offset-4"
                >
                  Voir plus de jours
                </button>
                <div data-heures role="group" aria-label="Heure" className="choix-en-grille mt-5" />
              </div>
              <Erreur champ="creneau" />
            </fieldset>

            <div className="grid gap-5 sm:grid-cols-2">
              <Champ nom="prenom" libelle="Prénom">
                <input
                  id="prenom"
                  name="prenom"
                  autoComplete="given-name"
                  maxLength={50}
                  required
                  aria-describedby="erreur-prenom"
                  className="saisie"
                />
              </Champ>
              <Champ nom="telephone" libelle="Téléphone">
                <input
                  id="telephone"
                  name="telephone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="0692 12 34 56"
                  required
                  aria-describedby="erreur-telephone"
                  className="saisie"
                />
              </Champ>
              <Champ nom="email" libelle="Email" facultatif>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Pour la confirmation"
                  aria-describedby="erreur-email"
                  className="saisie"
                />
              </Champ>
              <Champ nom="objectif" libelle="Ton objectif" facultatif>
                <select
                  id="objectif"
                  name="objectif"
                  aria-describedby="erreur-objectif"
                  className="saisie"
                >
                  <option value="">Je ne sais pas encore</option>
                  {OBJECTIFS.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </Champ>
            </div>

            {/* Champ piège : invisible, hors du clavier et des lecteurs d'écran. */}
            <div aria-hidden="true" className="hidden">
              <label htmlFor="site">Ne remplis pas ce champ</label>
              <input id="site" name="site" tabIndex={-1} autoComplete="off" />
            </div>

            <div>
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  name="consentement"
                  required
                  aria-describedby="erreur-consentement"
                  className="mt-0.5 size-6 shrink-0 accent-volt"
                />
                <span>
                  J’accepte que le club garde ces informations pour organiser ma séance et me
                  recontacter.
                </span>
              </label>
              <Erreur champ="consentement" />
              <p className="mt-2 text-[0.9375rem] text-discret">
                Elles ne servent qu’à ça, et sont effacées au bout de trois ans.{' '}
                <a href="/confidentialite" className="underline">
                  Tes données et tes droits
                </a>
              </p>
            </div>

            <div>
              <div data-robots />
              <p data-message role="alert" className="erreur mb-4 text-lg empty:hidden" />
              <button type="submit" disabled className="bouton bouton-principal">
                Réserver mon essai gratuit
              </button>
            </div>
          </form>

          <template id="modele-choix">
            <label className="choix">
              <input type="radio" />
              <span />
            </label>
          </template>
        </div>

        <aside className="grid content-start gap-10">
          {aApporter.length > 0 && (
            <div>
              <h2 className="text-petit">À apporter</h2>
              <ul className="mt-3 grid gap-2">
                {aApporter.map((chose) => (
                  <li key={chose} className="flex gap-2">
                    <Icone nom="coche" className="mt-0.5 size-5 shrink-0" />
                    {chose}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {adresse && (
            <div>
              <h2 className="text-petit">Où ça se passe</h2>
              <address className="mt-3 not-italic">{adresse}</address>
              {horaires.map(({ jours, heures }) => (
                <p key={heures} className="text-discret">
                  {jours}, {heures}
                </p>
              ))}
            </div>
          )}
          {avis.slice(0, AVIS_PRES_DU_FORMULAIRE).map((un) => (
            <CarteAvis key={un.id} avis={un} />
          ))}
        </aside>
      </div>

      {questions.length > 0 && <Questions questions={questions} sansBouton />}
      <script type="module" src={manifeste.essai} defer />
    </>
  )
}

const Erreur = ({ champ }: { champ: string }) => (
  <p id={`erreur-${champ}`} className="erreur mt-1.5 empty:hidden" />
)

const Champ = ({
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
