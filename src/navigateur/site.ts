/** Chargé sur toutes les pages. Sans lui, le site marche : il n'ajoute que l'heure qu'il est. */
import { direEtat, etat, heuresAllumees, type Ouverture } from '../lib/ouverture'
import { afficherMoment } from '../lib/temps'

const tous = <Element extends HTMLElement>(selecteur: string) =>
  document.querySelectorAll<Element>(selecteur)

const ecrire = (selecteur: string, texte: string) =>
  tous(selecteur).forEach((element) => (element.textContent = texte))

/** L'heure en direct : phrases « ouvert / fermé », tubes du haut de page, titre final. */
function afficherLHeure(ouverture: Ouverture) {
  const maintenant = new Date()
  const actuel = etat(ouverture, maintenant)
  if (!actuel) return

  ecrire('[data-etat]', direEtat(ouverture, maintenant))

  const allumees = heuresAllumees(ouverture, maintenant)
  const [heure] = afficherMoment(maintenant).split('h')
  tous('[data-tubes] > *').forEach((tube, rang) => {
    tube.toggleAttribute('data-allume', allumees[rang])
    tube.toggleAttribute('data-maintenant', actuel.ouvert && rang === Number(heure))
  })

  if (actuel.ouvert) {
    ecrire('[data-final-debut]', `Il est ${afficherMoment(maintenant)}.`)
    ecrire('[data-final-fin]', 'C’est ouvert.')
  } else if (actuel.ouvre) {
    ecrire('[data-final-debut]', 'On ouvre')
    ecrire('[data-final-fin]', `${actuel.ouvre}.`)
  }
}

const { ouverture } = document.body.dataset
if (ouverture) {
  const horaires = JSON.parse(ouverture) as Ouverture
  afficherLHeure(horaires)
  setInterval(() => afficherLHeure(horaires), 20_000)
}

/** Le menu du téléphone se ferme avec Échap, ou en touchant ailleurs. */
const menu = document.querySelector<HTMLDetailsElement>('details[data-menu]')
if (menu) {
  addEventListener('keydown', ({ key }) => {
    if (key !== 'Escape' || !menu.open) return
    menu.open = false
    menu.querySelector('summary')?.focus()
  })
  addEventListener('click', ({ target }) => {
    if (menu.open && !menu.contains(target as Node)) menu.open = false
  })
}
