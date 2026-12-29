import type { Metadata } from 'next'
import { resumerHoraires } from '../../../lib/ouverture'
import manifeste from '../../../navigateur/manifeste.json'
import { Champ, Formulaire } from '../../../site/composants/Formulaire'
import { HautDePage } from '../../../site/composants/HautDePage'
import { Bronze } from '../../../site/composants/Section'
import { contenuDuSite } from '../../../site/contenu'
import { lienAppel } from '../../../site/navigation'
import { FicheDuClub } from '../../../site/sections/FicheDuClub'
import { Final } from '../../../site/sections/Final'

export const metadata: Metadata = {
  title: 'Contact, horaires et accès — AC GYM, L’Étang-Salé',
  description:
    'Adresse, téléphone, horaires et plan d’accès de la salle de sport AC GYM, à L’Étang-Salé, La Réunion.',
}

export default async function Contact() {
  const club = await (await contenuDuSite()).club()
  const appel = lienAppel(club)
  const horaires = resumerHoraires(club.horaires ?? [])

  return (
    <>
      <HautDePage
        titre={
          <>
            Une <Bronze>question</Bronze> ?
          </>
        }
        intro="Appelle-nous, ou écris-nous : on te répond par email ou par téléphone."
      />

      <div className="contenu grid gap-x-16 gap-y-12 py-8 md:py-12 lg:grid-cols-[1fr_1.5fr]">
        <div className="grid content-start gap-8">
          {appel && (
            <div>
              <h2 className="titre-de-colonne mb-1!">Par téléphone</h2>
              <a href={appel} data-clic="appel" className="font-titre text-moyen">
                {club.telephone}
              </a>
            </div>
          )}
          {club.email && (
            <div>
              <h2 className="titre-de-colonne mb-1!">Par email</h2>
              <a href={`mailto:${club.email}`} className="text-lg underline underline-offset-4">
                {club.email}
              </a>
            </div>
          )}
          {horaires.length > 0 && (
            <div>
              <h2 className="titre-de-colonne mb-1!">Horaires</h2>
              {horaires.map(({ jours, heures }) => (
                <p key={heures} className="text-lg">
                  {jours}, {heures}
                </p>
              ))}
              <p data-etat suppressHydrationWarning className="text-discret empty:hidden" />
            </div>
          )}
        </div>

        <div className="avec-script">
          <h2 className="mb-6 text-moyen">Écris-nous</h2>
          <Formulaire action="contact" club={club} bouton="Envoyer mon message">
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
              <Champ nom="reponse" libelle="Ton email ou ton téléphone">
                <input
                  id="reponse"
                  name="reponse"
                  autoComplete="email"
                  autoCapitalize="none"
                  required
                  aria-describedby="erreur-reponse"
                  className="saisie"
                />
              </Champ>
              <div className="sm:col-span-2">
                <Champ nom="message" libelle="Ton message">
                  <textarea
                    id="message"
                    name="message"
                    rows={6}
                    maxLength={2000}
                    required
                    aria-describedby="erreur-message"
                    className="saisie"
                  />
                </Champ>
                <p className="mt-2 text-[0.9375rem] text-discret">
                  Ton message sert seulement à te répondre. Il est effacé au bout d’un an.{' '}
                  <a href="/confidentialite" className="underline">
                    Tes données et tes droits
                  </a>
                </p>
              </div>
            </div>
          </Formulaire>
          <div data-envoye hidden tabIndex={-1} className="rounded-carte bg-surface p-8">
            <h3 className="text-petit">C’est envoyé.</h3>
            <p className="mt-2">L’équipe te répond dès qu’elle peut.</p>
          </div>
        </div>
      </div>

      <Final club={club} />
      <FicheDuClub />
      <script type="module" src={manifeste.contact} defer />
    </>
  )
}
