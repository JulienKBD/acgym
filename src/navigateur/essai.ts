/** Le formulaire d'essai : créneaux en direct. Le reste est dans `src/formulaires`. */
import { retenirLeCreneau } from '../essai/memoire'
import { lireSaisie } from '../essai/saisie'
import { equiper } from '../formulaires/navigateur'
import type { JourLibre } from '../lib/creneaux'
import { mesurer } from '../lib/mesurer'
import { afficherHeure, direLeJour } from '../lib/temps'

const JOURS_VISIBLES = 8

const formulaire = document.querySelector<HTMLFormElement>('form[action="/actions/reserver"]')!
const trouver = <Element extends HTMLElement>(selecteur: string) =>
  formulaire.querySelector<Element>(selecteur)!
const telephone = formulaire.dataset.telephone ?? ''

const zoneJours = trouver('[data-jours]')
const zoneHeures = trouver('[data-heures]')
const attente = trouver('[data-attente]')
const plusDeJours = trouver<HTMLButtonElement>('[data-plus-de-jours]')
const modele = document.querySelector<HTMLTemplateElement>('#modele-choix')!

const format = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('fr-FR', { ...options, timeZone: 'UTC' })
const semaine = format({ weekday: 'short' })
const quantieme = format({ day: 'numeric', month: 'short' })

/** « mar. », et dessous « 15 déc. ». */
const jourCourt = (jour: string) => {
  const date = new Date(`${jour}T00:00:00Z`)
  return `${semaine.format(date)}\n${quantieme.format(date)}`
}

function choix(name: string, value: string, texte: string, description?: string): HTMLElement {
  const element = (modele.content.cloneNode(true) as DocumentFragment).querySelector('label')!
  const radio = element.querySelector('input')!
  radio.name = name
  radio.value = value
  if (description) radio.setAttribute('aria-label', description)
  element.querySelector('span')!.textContent = texte
  return element
}

async function chargerLesCreneaux() {
  const avant = jourChoisi()
  let jours: JourLibre[]
  try {
    const reponse = await fetch('/actions/creneaux')
    if (!reponse.ok) throw new Error()
    jours = (await reponse.json()) as JourLibre[]
  } catch {
    attente.textContent = `Les créneaux ne s’affichent pas. Recharge la page, ou appelle-nous au ${telephone}.`
    attente.hidden = false
    return
  }
  attente.hidden = jours.length > 0
  attente.textContent = `Tous les créneaux sont pris pour l’instant. Appelle-nous au ${telephone}.`

  zoneJours.replaceChildren(
    ...jours.map(({ jour }, rang) => {
      const element = choix('jour', jour, jourCourt(jour), direLeJour(jour))
      element.hidden = rang >= JOURS_VISIBLES
      return element
    }),
  )
  plusDeJours.hidden = jours.length <= JOURS_VISIBLES

  const montrer = (jour: string) =>
    zoneHeures.replaceChildren(
      ...(jours.find((un) => un.jour === jour)?.heures ?? []).map((heure) =>
        choix('creneau', `${jour}T${heure}`, afficherHeure(heure)),
      ),
    )
  zoneJours.onchange = () => montrer(jourChoisi()!)

  const radios = [...zoneJours.querySelectorAll('input')]
  const choisi = radios.find(({ value }) => value === avant) ?? radios[0]
  if (!choisi) return zoneHeures.replaceChildren()
  choisi.checked = true
  choisi.closest('label')!.hidden = false
  montrer(choisi.value)
}

const jourChoisi = () => zoneJours.querySelector<HTMLInputElement>('input:checked')?.value

plusDeJours.addEventListener('click', () => {
  const caches = zoneJours.querySelectorAll<HTMLElement>('label[hidden]')
  caches.forEach((element) => (element.hidden = false))
  plusDeJours.hidden = true
  caches[0]?.querySelector('input')?.focus()
})

equiper<'pris' | 'deja'>(formulaire, {
  lireSaisie,
  enCours: 'Réservation en cours…',
  refus: {
    pris: 'Ce créneau vient d’être pris. Choisis-en un autre, le reste est gardé.',
    deja: `Ce numéro a déjà une séance à venir. Pour la déplacer, appelle-nous au ${telephone}.`,
  },
  apresRefus: (raison) => (raison === 'pris' ? chargerLesCreneaux() : undefined),
  reussi: (corps) => {
    retenirLeCreneau((corps as { creneau: string }).creneau)
    location.href = '/essai/merci'
  },
})

formulaire.addEventListener('focusin', () => mesurer('trial_form_start'), { once: true })
void chargerLesCreneaux()
