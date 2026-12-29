import type { Metadata } from 'next'
import { preparerOuverture } from '../../../lib/ouverture'
import { semaineDeCours } from '../../../lib/planning'
import { afficherDate, afficherHeure, jourReunion } from '../../../lib/temps'
import manifeste from '../../../navigateur/manifeste.json'
import type { Cours, TypeCours } from '../../../payload-types'
import { HautDePage } from '../../../site/composants/HautDePage'
import { Bronze } from '../../../site/composants/Section'
import { contenuDuSite } from '../../../site/contenu'
import { Essayer } from '../../../site/sections/Essayer'

const NIVEAUX: Record<Cours['niveau'], string | undefined> = {
  tous: undefined,
  debutant: 'Débutant',
  intermediaire: 'Intermédiaire',
  confirme: 'Confirmé',
}

export const metadata: Metadata = {
  title: 'Planning des cours — AC GYM, L’Étang-Salé',
  description:
    'Les cours collectifs de la semaine à AC GYM, salle de sport à L’Étang-Salé : jours, heures, coachs et niveaux.',
}

const enTitre = (mot: string) => mot.charAt(0).toUpperCase() + mot.slice(1)

export default async function Planning() {
  const site = await contenuDuSite()
  const [club, fermetures, cours] = await Promise.all([
    site.club(),
    site.fermetures(),
    site.cours(),
  ])
  const aujourdhui = jourReunion(new Date())
  const semaine = semaineDeCours(cours, fermetures, aujourdhui)
  const types = typesDe(cours)

  return (
    <>
      <HautDePage
        titre={
          <>
            Les cours de la <Bronze>semaine</Bronze>
          </>
        }
        intro={
          cours.length > 0
            ? undefined
            : 'Le planning des cours collectifs arrive bientôt. Pour t’entraîner librement, la salle est ouverte sans rendez-vous.'
        }
      />

      {fermetures.length > 0 && (
        <section aria-label="Fermetures exceptionnelles" className="contenu pt-6">
          <ul className="grid gap-1 rounded-carte border border-trait px-6 py-4">
            {fermetures.map(({ id, motif, debut, fin }) => (
              <li key={id}>
                <strong className="font-semibold">{direLaPeriode(debut, fin)}</strong> : fermé,{' '}
                {motif}
              </li>
            ))}
          </ul>
        </section>
      )}

      {cours.length > 0 && (
        <div data-planning className="contenu pt-8 pb-16 md:pb-24">
          {types.length > 1 && (
            <fieldset className="avec-script mb-6">
              <legend className="mb-2 font-semibold">Type de cours</legend>
              <div className="flex flex-wrap gap-2">
                {[{ id: '', nom: 'Tous' }, ...types].map(({ id, nom }) => (
                  <label key={id} className="choix">
                    <input
                      type="radio"
                      name="type"
                      value={id}
                      defaultChecked={id === ''}
                      autoComplete="off"
                    />
                    <span className="min-h-11! px-4!">{nom}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <div
            role="group"
            aria-label="Jour"
            className="avec-script mb-6 grid grid-cols-7 gap-1 lg:hidden"
          >
            {semaine.map(({ jour, aujourdhui }) => (
              <label key={jour} className="choix">
                <input
                  type="radio"
                  name="jour"
                  value={jour}
                  aria-label={jour}
                  defaultChecked={aujourdhui}
                  autoComplete="off"
                />
                <span className="px-0!">{enTitre(jour.slice(0, 3))}</span>
              </label>
            ))}
          </div>
          <p role="status" className="sr-only" />

          <ol className="grid gap-x-3 gap-y-10 lg:grid-cols-7">
            {semaine.map(({ jour, aujourdhui, fermeture, cours }) => (
              <li
                key={jour}
                data-jour={jour}
                data-choisi={aujourdhui ? '' : undefined}
                suppressHydrationWarning
                className="jour-de-cours min-w-0"
              >
                <h2 className="relative border-b border-trait pb-2 text-petit lg:pt-6">
                  {jour}
                  <span
                    data-aujourdhui
                    hidden={!aujourdhui}
                    className="block font-texte text-sm font-semibold text-bronze normal-case lg:absolute lg:top-0"
                  >
                    Aujourd’hui
                  </span>
                </h2>
                {fermeture && <p className="mt-3 font-semibold">{fermeture}</p>}
                <ul className="mt-3 grid gap-3">
                  {cours.map((un) => (
                    <UnCours key={un.id} cours={un} />
                  ))}
                </ul>
                <p data-vide hidden={cours.length > 0} className="mt-3 text-discret">
                  Pas de cours.
                </p>
              </li>
            ))}
          </ol>
        </div>
      )}

      <Essayer club={club} ouverture={preparerOuverture(club.horaires ?? [], fermetures)} />
      {cours.length > 0 && <script type="module" src={manifeste.planning} defer />}
    </>
  )
}

function UnCours({ cours }: { cours: Cours }) {
  const { nom, type, debut, fin, coach, niveau, description } = cours
  const details = [typeof coach === 'object' && coach?.nom, NIVEAUX[niveau]].filter(Boolean)
  return (
    <li
      data-type={typeof type === 'object' ? type?.id : type}
      className="rounded-bouton bg-surface p-4"
    >
      <p className="font-semibold">
        {afficherHeure(debut)} – {afficherHeure(fin)}
      </p>
      <h3 className="mt-1 text-petit break-words hyphens-auto">{nom}</h3>
      {details.length > 0 && <p className="text-discret">{details.join(', ')}</p>}
      {description && (
        <details className="mt-2">
          <summary className="cursor-pointer underline underline-offset-4">
            Le cours<span className="sr-only"> {nom}</span> en bref
          </summary>
          <p className="mt-2 text-discret">{description}</p>
        </details>
      )}
    </li>
  )
}

/** Les types qui ont au moins un cours, dans l'ordre choisi par le club. */
function typesDe(cours: Cours[]): TypeCours[] {
  const types = cours.map(({ type }) => type).filter((type) => typeof type === 'object' && type)
  return [...new Map((types as TypeCours[]).map((type) => [type.id, type])).values()].sort(
    (a, b) => ((a._order ?? '') < (b._order ?? '') ? -1 : 1),
  )
}

/** « 25 décembre » ou « Du 25 décembre au 1er janvier ». */
function direLaPeriode(debut: string, fin?: string | null): string {
  const premier = afficherDate(debut.slice(0, 10))
  const dernier = fin ? afficherDate(fin.slice(0, 10)) : premier
  return premier === dernier ? `Le ${premier}` : `Du ${premier} au ${dernier}`
}
