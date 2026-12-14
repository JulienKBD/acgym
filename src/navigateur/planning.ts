/** Le planning : un jour à la fois sur téléphone, et le filtre par type de cours. */
import { jourDeSemaine, jourReunion } from '../lib/temps'

const planning = document.querySelector<HTMLElement>('[data-planning]')!
const jours = [...planning.querySelectorAll<HTMLElement>('[data-jour]')]
const annonce = planning.querySelector<HTMLElement>('[role="status"]')!

const montrerLeJour = (choisi: string) => {
  for (const jour of jours) jour.toggleAttribute('data-choisi', jour.dataset.jour === choisi)
}

function filtrer(type: string) {
  let total = 0
  for (const jour of jours) {
    const cours = [...jour.querySelectorAll<HTMLElement>('[data-type]')]
    for (const un of cours) un.hidden = type !== '' && un.dataset.type !== type
    const restants = cours.filter(({ hidden }) => !hidden).length
    jour.querySelector<HTMLElement>('[data-vide]')!.hidden = restants > 0
    total += restants
  }
  annonce.textContent = `${total} cours dans la semaine`
}

planning.addEventListener('change', ({ target }) => {
  const { name, value } = target as HTMLInputElement
  if (name === 'jour') montrerLeJour(value)
  else filtrer(value)
})

/** La page vient du cache : juste après minuit, elle montre encore la veille. */
const aujourdhui = jourDeSemaine(jourReunion(new Date()))
const radio = planning.querySelector<HTMLInputElement>(`input[value="${aujourdhui}"]`)!
if (!radio.checked) {
  radio.checked = true
  montrerLeJour(aujourdhui)
  for (const jour of jours) {
    jour.querySelector<HTMLElement>('[data-aujourdhui]')!.hidden = jour.dataset.jour !== aujourdhui
  }
}
