/** Écrit le créneau réservé, laissé par `essai.ts`. Il ne quitte pas le navigateur de la personne. */
import { nomDeFichier } from '../essai/agenda'
import { creneauRetenu } from '../essai/memoire'
import { afficherHeure, direLeJour } from '../lib/temps'

const creneau = creneauRetenu()
const [jour, heure] = creneau?.split('T') ?? []
if (creneau && jour && heure) {
  document.querySelector('[data-quand]')!.textContent =
    `${direLeJour(jour)} à ${afficherHeure(heure)}`
  const agenda = document.querySelector<HTMLAnchorElement>('[data-agenda]')!
  agenda.href = `/actions/agenda/${nomDeFichier(creneau)}`
  agenda.hidden = false
}
