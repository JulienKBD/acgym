import type { Metadata } from 'next'
import manifeste from '../../../../navigateur/manifeste.json'
import { Bouton } from '../../../../site/composants/Bouton'
import { HautDePage } from '../../../../site/composants/HautDePage'
import { Bronze } from '../../../../site/composants/Section'
import { contenuDuSite } from '../../../../site/contenu'
import { adresseDuClub, lienAppel, lienItineraire } from '../../../../site/navigation'

export const metadata: Metadata = {
  title: 'C’est réservé — AC GYM',
  robots: { index: false },
}

/** La même page pour tout le monde : `src/navigateur/merci.ts` y écrit le créneau de la personne. */
export default async function Merci() {
  const site = await contenuDuSite()
  const [club, aApporter] = await Promise.all([site.club(), site.aApporter()])
  const adresse = adresseDuClub(club)
  const itineraire = lienItineraire(club)
  const appel = lienAppel(club)
  const reseaux = [
    { nom: 'Instagram', adresse: club.instagram },
    { nom: 'Facebook', adresse: club.facebook },
  ].filter(({ adresse }) => adresse)

  return (
    <>
      <HautDePage
        titre={
          <>
            C’est <Bronze>réservé.</Bronze>
          </>
        }
        intro="Ta place t’attend. Rien d’autre à faire."
      />
      <div className="contenu grid gap-10 py-8 md:py-12">
        <div>
          <p
            data-quand
            suppressHydrationWarning
            className="font-titre text-moyen uppercase empty:hidden"
          />
          {adresse && <address className="mt-1 text-lg not-italic">{adresse}</address>}
          <div className="mt-6 flex flex-wrap gap-3">
            <a data-agenda hidden href="/essai" className="bouton bouton-principal">
              Ajouter à mon agenda
            </a>
            {itineraire && (
              <Bouton href={itineraire} secondaire clic="itineraire">
                Itinéraire
              </Bouton>
            )}
          </div>
        </div>

        <div className="grid max-w-4xl gap-10 border-t border-trait pt-10 md:grid-cols-3">
          {aApporter.length > 0 && (
            <div>
              <h2 className="text-petit">À apporter</h2>
              <ul className="mt-2 text-discret">
                {aApporter.map((chose) => (
                  <li key={chose}>{chose}</li>
                ))}
              </ul>
            </div>
          )}
          {appel && (
            <div>
              <h2 className="text-petit">Un empêchement ?</h2>
              <p className="mt-2 text-discret">
                Appelle-nous au{' '}
                <a href={appel} data-clic="appel" className="text-clair underline">
                  {club.telephone}
                </a>
                , on libère ta place.
              </p>
            </div>
          )}
          {reseaux.length > 0 && (
            <div>
              <h2 className="text-petit">D’ici là</h2>
              <p className="mt-2 text-discret">Suis la vie du club :</p>
              <ul className="flex gap-5">
                {reseaux.map(({ nom, adresse }) => (
                  <li key={nom}>
                    <a href={adresse!} className="inline-block py-1 underline">
                      {nom}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
      <script type="module" src={manifeste.merci} defer />
    </>
  )
}
