import type { Metadata } from 'next'
import { preparerOuverture } from '../../../lib/ouverture'
import manifeste from '../../../navigateur/manifeste.json'
import type { LaSalle } from '../../../payload-types'
import { BoutonEssai } from '../../../site/composants/Bouton'
import { HautDePage } from '../../../site/composants/HautDePage'
import { Icone } from '../../../site/composants/Icones'
import { estAffichable, Photo } from '../../../site/composants/Photo'
import { Section, Bronze } from '../../../site/composants/Section'
import { contenuDuSite } from '../../../site/contenu'
import { Equipe } from '../../../site/sections/Equipe'
import { Essayer } from '../../../site/sections/Essayer'

export const metadata: Metadata = {
  title: 'La salle et le matériel — AC GYM, L’Étang-Salé',
  description:
    'Les zones, le matériel, les photos et l’équipe d’AC GYM, salle de sport à L’Étang-Salé, La Réunion.',
}

export default async function Salle() {
  const site = await contenuDuSite()
  const [club, fermetures, salle, coachs] = await Promise.all([
    site.club(),
    site.fermetures(),
    site.salle(),
    site.coachs(),
  ])
  const zones = (salle.zones ?? []).filter(({ nom }) => nom)
  const galerie = (salle.galerie ?? []).filter(estAffichable)
  const video = lireVideo(salle)

  return (
    <>
      <HautDePage
        titre={
          <>
            La <Bronze>salle</Bronze>
          </>
        }
        intro={salle.presentation}
      />

      {zones.length > 0 && (
        <section aria-label="Les zones" className="contenu py-10 md:py-16">
          <ul className="grid gap-12 md:gap-20">
            {zones.map(({ id, nom, description, photo, materiel }) => (
              <li
                key={id}
                className="grid items-center gap-x-14 gap-y-5 md:grid-cols-[1.3fr_1fr] md:even:grid-cols-[1fr_1.3fr] md:even:*:first:order-last"
              >
                <div
                  className={`photo-club aspect-3/2 rounded-carte ${estAffichable(photo) ? '' : 'sans-photo'}`}
                >
                  <Photo photo={photo} tailles="(min-width: 768px) 56vw, 100vw" />
                </div>
                <div>
                  <h2 className="text-moyen">{nom}</h2>
                  {description && <p className="mt-3 text-lg">{description}</p>}
                  {materiel && materiel.length > 0 && (
                    <ul className="mt-5 grid gap-x-6 gap-y-2 text-discret sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
                      {materiel.map((appareil) => (
                        <li key={appareil} className="border-t border-trait pt-2">
                          {appareil}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <BoutonEssai emplacement="zones" className="mt-12" />
        </section>
      )}

      {video && (
        <section aria-label="Vidéo" className="contenu pb-14 md:pb-20">
          <a
            href={video.adresse}
            data-video="aspect-video w-full rounded-carte bg-surface"
            data-titre={video.titre}
            className="photo-club group relative block aspect-video rounded-carte"
          >
            <Photo photo={salle.affiche} tailles="(min-width: 1408px) 80rem, 100vw" decor />
            <span className="fondu-bas absolute inset-0 z-10" />
            <span className="sur-photo absolute inset-x-0 bottom-0 z-20 flex items-center gap-4 p-5 text-lg font-semibold md:p-8">
              <span className="grid size-16 shrink-0 place-items-center rounded-full fond-bronze border">
                <Icone nom="lecture" className="size-8" />
              </span>
              <span>
                <span className="sr-only">Lire la vidéo : </span>
                {video.titre}
              </span>
            </span>
          </a>
        </section>
      )}

      {galerie.length > 0 && (
        <Section
          id="galerie"
          titre={
            <>
              En <Bronze>images</Bronze>
            </>
          }
        >
          <ul className="columns-2 gap-3 md:columns-3 md:gap-5">
            {galerie.map((photo) => (
              <li
                key={photo.id}
                className="photo-club mb-3 break-inside-avoid rounded-bouton md:mb-5"
              >
                <Photo photo={photo} tailles="(min-width: 768px) 33vw, 50vw" />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {coachs.length > 0 && <Equipe coachs={coachs} />}
      <Essayer club={club} ouverture={preparerOuverture(club.horaires ?? [], fermetures)} />
      {video && <script type="module" src={manifeste.salle} defer />}
    </>
  )
}

/** Sans photo à montrer avant la lecture, la vidéo laisserait un grand vide : elle attend. */
function lireVideo({ video, affiche }: Partial<LaSalle>) {
  if (!video || typeof video !== 'object' || !video.filename || !estAffichable(affiche)) return
  return { adresse: `/videos/${video.version}/${video.filename}`, titre: video.titre }
}
