import type { Payload } from 'payload'
import { direLeCreneau } from '../../essai/courriels'
import { afficherDate } from '../../lib/temps'
import type { Evenement } from '../../mesures/evenements'
import { semaines } from '../../mesures/mesures'

const SEANCES = 6
const SEMAINES = 6

const COLONNES: [Evenement, string][] = [
  ['trial_form_submit', 'Essais réservés en ligne'],
  ['trial_form_start', 'Formulaires commencés'],
  ['cta_click', 'Clics sur « Réserver »'],
  ['tel_click', 'Appels'],
  ['directions_click', 'Itinéraires'],
]

/** En haut de l'accueil du back-office : qui vient bientôt, et ce que le site rapporte. */
export async function TableauDeBord({ payload }: { payload: Payload }) {
  const maintenant = new Date()
  const [{ docs: seances }, { totalDocs: messages }, dernieres] = await Promise.all([
    payload.find({
      collection: 'demandes-essai',
      where: {
        statut: { equals: 'reserve' },
        creneau: { greater_than: new Date(maintenant.getTime() - 90 * 60_000).toISOString() },
      },
      sort: 'creneau',
      limit: SEANCES,
    }),
    payload.count({ collection: 'messages', where: { traite: { not_equals: true } } }),
    semaines(payload, maintenant, SEMAINES),
  ])

  return (
    <div className="tableau-de-bord">
      <section aria-labelledby="prochains-essais">
        <h2 id="prochains-essais">Prochains essais</h2>
        {seances.length === 0 ? (
          <p>Aucune séance réservée pour l’instant.</p>
        ) : (
          <ul>
            {seances.map(({ id, prenom, telephone, creneau }) => (
              <li key={id}>
                <a href={`/admin/collections/demandes-essai/${id}`}>{prenom}</a>,{' '}
                {direLeCreneau(creneau)}, {telephone}
              </li>
            ))}
          </ul>
        )}
        {messages > 0 && (
          <p>
            <a href="/admin/collections/messages">
              {messages === 1 ? '1 message attend' : `${messages} messages attendent`} une réponse
            </a>
          </p>
        )}
      </section>

      <section aria-labelledby="par-semaine">
        <h2 id="par-semaine">Le site, semaine par semaine</h2>
        <div
          className="tableau-de-bord__cadre"
          role="region"
          aria-label="Chiffres par semaine"
          tabIndex={0}
        >
          <table>
            <thead>
              <tr>
                <th scope="col">Semaine du</th>
                {COLONNES.map(([evenement, titre]) => (
                  <th key={evenement} scope="col">
                    {titre}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dernieres.map(({ lundi, totaux }) => (
                <tr key={lundi}>
                  <th scope="row">{afficherDate(lundi)}</th>
                  {COLONNES.map(([evenement]) => (
                    <td key={evenement}>{totaux[evenement] ?? 0}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
