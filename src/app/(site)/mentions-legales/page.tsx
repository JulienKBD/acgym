import type { Metadata } from 'next'
import { HautDePage } from '../../../site/composants/HautDePage'
import { contenuDuSite } from '../../../site/contenu'

export const metadata: Metadata = { title: 'Mentions légales — AC GYM' }

/** Ce que le club n'a pas encore rempli n'apparaît pas : rien n'est inventé. */
export default async function MentionsLegales() {
  const site = await contenuDuSite()
  const [club, legal] = await Promise.all([site.club(), site.legal()])
  const editeur = [
    ['Entreprise', legal.raisonSociale],
    ['Forme', legal.formeJuridique],
    ['Siège', legal.siege],
    ['SIRET', legal.siret],
    ['Immatriculation', legal.registre],
    ['TVA', legal.tva],
    ['Directeur de la publication', legal.directeur],
    ['Téléphone', club.telephone],
    ['Email', club.email],
  ].filter(([, valeur]) => valeur)

  return (
    <>
      <HautDePage titre="Mentions légales" />
      <div className="contenu pt-6 pb-20">
        <div className="texte">
          <h2>Qui édite ce site</h2>
          <p>AC GYM (Anabolic Concept Gym), salle de sport à L’Étang-Salé, La Réunion.</p>
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
            {editeur.map(([nom, valeur]) => (
              <div key={nom} className="sm:col-span-2 sm:grid sm:grid-cols-subgrid">
                <dt className="text-discret">{nom}</dt>
                <dd>{valeur}</dd>
              </div>
            ))}
          </dl>

          <h2>Qui l’héberge</h2>
          <p>
            Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, États-Unis. Téléphone :
            +1 650 319 8930. Site :{' '}
            <a href="https://www.cloudflare.com/fr-fr/">www.cloudflare.com</a>
          </p>

          {legal.mediateur && (
            <>
              <h2>En cas de litige</h2>
              <p>
                Parle-nous-en d’abord. Si on ne trouve pas d’accord, tu peux saisir gratuitement le
                médiateur de la consommation :
              </p>
              <p className="whitespace-pre-line">{legal.mediateur}</p>
            </>
          )}

          <h2>Textes et images</h2>
          <p>
            Les textes, les photos, les vidéos et le logo appartiennent à AC GYM. Demande-nous avant
            de les réutiliser. Le plan vient des contributeurs d’
            <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>.
          </p>

          <h2>Tes données</h2>
          <p>
            Tout est expliqué sur la page <a href="/confidentialite">Tes données et tes droits</a>.
          </p>
        </div>
      </div>
    </>
  )
}
