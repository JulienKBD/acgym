/** Chargé sur toutes les pages. Sans lui, le site marche : il n'ajoute que l'heure qu'il est. */
import { direEtat, etat, heuresAllumees, type Ouverture } from '../lib/ouverture'
import { mesurer } from '../lib/mesurer'
import { afficherMoment, jourReunion } from '../lib/temps'
import type { Emplacement } from '../mesures/evenements'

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

/** La page vient du cache : elle peut encore montrer une promo finie hier soir. */
function retirerLaPromoFinie() {
  const promo = document.querySelector<HTMLElement>('[data-dernier-jour]')
  if (promo && jourReunion(new Date()) > promo.dataset.dernierJour!) promo.remove()
}

const horaires = JSON.parse(document.body.dataset.ouverture!) as Ouverture
function actualiser() {
  afficherLHeure(horaires)
  retirerLaPromoFinie()
}
actualiser()
setInterval(actualiser, 20_000)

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

/** La page où l'on est, dans le menu. Un article compte comme « Conseils ». */
for (const lien of tous<HTMLAnchorElement>('a[data-page]')) {
  const { pathname } = lien
  if (location.pathname === pathname) lien.setAttribute('aria-current', 'page')
  else if (pathname !== '/' && location.pathname.startsWith(`${pathname}/`)) {
    lien.setAttribute('aria-current', 'true')
  }
}

/** Essai, appel, itinéraire : un compteur par jour, rien sur la personne. */
const CLICS = { essai: 'cta_click', appel: 'tel_click', itineraire: 'directions_click' } as const
addEventListener('click', ({ target }) => {
  const lien = (target as Element).closest<HTMLElement>('[data-clic]')
  if (!lien) return
  const { clic, emplacement } = lien.dataset
  mesurer(CLICS[clic as keyof typeof CLICS], emplacement as Emplacement | undefined)
})
