/** Le formulaire d'essai : créneaux en direct, vérification, envoi. */
import type { Refus } from '../essai/formulaire'
import { retenirLeCreneau } from '../essai/memoire'
import { lireSaisie, type Champ, type Erreurs } from '../essai/saisie'
import type { JourLibre } from '../lib/creneaux'
import { mesurer } from '../lib/mesurer'
import { afficherHeure, direLeJour } from '../lib/temps'

type Turnstile = {
  render(zone: HTMLElement, options: Record<string, unknown>): string
  reset(widget: string): void
}
declare global {
  var turnstile: Turnstile | undefined
}

const JOURS_VISIBLES = 8
const ATTENTE_DU_JETON = 10_000

const formulaire = document.querySelector<HTMLFormElement>('form[data-essai]')!
const trouver = <Element extends HTMLElement>(selecteur: string) =>
  formulaire.querySelector<Element>(selecteur)!
const champ = (nom: string) => formulaire.elements.namedItem(nom) as HTMLInputElement
const message = trouver('[data-message]')
const bouton = trouver<HTMLButtonElement>('button[type="submit"]')
const telephone = formulaire.dataset.telephone ?? ''

/* Les créneaux ------------------------------------------------------------------------------- */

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

/* La vérification ------------------------------------------------------------------------------ */

const CHAMPS: Champ[] = ['creneau', 'prenom', 'telephone', 'email', 'objectif', 'consentement']

const lire = () => ({
  ...Object.fromEntries(new FormData(formulaire)),
  consentement: champ('consentement').checked,
})

function montrerLesErreurs(erreurs: Erreurs) {
  for (const nom of CHAMPS) {
    document.querySelector(`#erreur-${nom}`)!.textContent = erreurs[nom] ?? ''
    if (nom !== 'creneau') champ(nom).setAttribute('aria-invalid', String(Boolean(erreurs[nom])))
  }
  const premier = CHAMPS.find((nom) => erreurs[nom])
  if (premier === 'creneau') formulaire.querySelector<HTMLElement>('[data-heures] input')?.focus()
  else if (premier) champ(premier).focus()
}

/** Une erreur affichée s'efface dès qu'elle est corrigée. Aucune n'apparaît pendant la frappe. */
formulaire.addEventListener('input', () => {
  const lue = lireSaisie(lire())
  const erreurs = lue.ok ? {} : lue.erreurs
  for (const nom of CHAMPS) {
    if (erreurs[nom]) continue
    document.querySelector(`#erreur-${nom}`)!.textContent = ''
    if (nom !== 'creneau') champ(nom).removeAttribute('aria-invalid')
  }
})

/* Turnstile : chargé au premier geste dans le formulaire, invisible pour presque tout le monde. --- */

const { cle } = formulaire.dataset
let widget: string | undefined
let jeton: string | undefined
let donnerLeJeton: ((jeton?: string) => void) | undefined

function chargerTurnstile() {
  const script = document.createElement('script')
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
  script.onload = () => {
    widget = globalThis.turnstile?.render(trouver('[data-robots]'), {
      sitekey: cle,
      appearance: 'interaction-only',
      theme: 'dark',
      language: 'fr',
      callback: (recu: string) => {
        jeton = recu
        donnerLeJeton?.(recu)
      },
      'expired-callback': () => (jeton = undefined),
      'error-callback': () => donnerLeJeton?.(),
    })
  }
  script.onerror = () => donnerLeJeton?.()
  document.head.appendChild(script)
}
formulaire.addEventListener('focusin', () => mesurer('trial_form_start'), { once: true })
if (cle) formulaire.addEventListener('focusin', chargerTurnstile, { once: true })

/** Un jeton ne sert qu'une fois. */
async function prendreLeJeton(): Promise<string | undefined> {
  if (!cle) return
  const recu =
    jeton ??
    (await new Promise<string | undefined>((resoudre) => {
      donnerLeJeton = resoudre
      setTimeout(resoudre, ATTENTE_DU_JETON)
    }))
  jeton = undefined
  if (widget) globalThis.turnstile?.reset(widget)
  return recu
}

/* L'envoi --------------------------------------------------------------------------------------- */

const REFUS = {
  pris: 'Ce créneau vient d’être pris. Choisis-en un autre, le reste est gardé.',
  deja: `Ce numéro a déjà une séance à venir. Pour la déplacer, appelle-nous au ${telephone}.`,
  robot: `La vérification anti-robots n’est pas passée. Réessaie, ou appelle-nous au ${telephone}.`,
}

formulaire.noValidate = true
formulaire.addEventListener('submit', async (evenement) => {
  evenement.preventDefault()
  if (bouton.disabled) return
  message.textContent = ''
  const saisie = lire()
  const lue = lireSaisie(saisie)
  montrerLesErreurs(lue.ok ? {} : lue.erreurs)
  if (!lue.ok) return

  const texte = bouton.textContent
  bouton.disabled = true
  bouton.textContent = 'Réservation en cours…'
  if (!(await envoyer(saisie))) {
    bouton.disabled = false
    bouton.textContent = texte
  }
})

/** Vrai si c'est réservé : la page change, le bouton reste désactivé. */
async function envoyer(saisie: ReturnType<typeof lire>): Promise<boolean> {
  try {
    const reponse = await fetch('/actions/reserver', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...saisie, jeton: await prendreLeJeton() }),
    })
    if (reponse.ok) {
      const { creneau } = (await reponse.json()) as { creneau: string }
      retenirLeCreneau(creneau)
      location.href = '/essai/merci'
      return true
    }
    if (reponse.status === 429) {
      message.textContent = 'Trop d’essais d’affilée. Attends une minute, puis réessaie.'
      return false
    }
    if (reponse.status >= 500) throw new Error()
    const refus = (await reponse.json()) as Refus
    if ('erreurs' in refus) {
      montrerLesErreurs(refus.erreurs)
      return false
    }
    message.textContent = REFUS[refus.raison]
    if (refus.raison === 'pris') await chargerLesCreneaux()
  } catch {
    message.textContent = navigator.onLine
      ? `Pas de connexion avec le club. Rien n’est perdu : réessaie, ou appelle-nous au ${telephone}.`
      : 'Pas de connexion à Internet. Rien n’est perdu : réessaie dès qu’elle revient.'
  }
  return false
}

/** Revenue par le bouton « Précédent » : les créneaux ont changé, le bouton était resté bloqué. */
addEventListener('pageshow', ({ persisted }) => {
  if (persisted) location.reload()
})

void chargerLesCreneaux()
bouton.disabled = false
