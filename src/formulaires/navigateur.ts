/** Dans le navigateur, ce que tous les formulaires du site font pareil : vérifier, protéger, envoyer. */
import type { Refus } from './recevoir'
import type { Erreurs, Lecture } from './regles'

type Turnstile = {
  render(zone: HTMLElement, options: Record<string, unknown>): string
  reset(widget: string): void
}
declare global {
  var turnstile: Turnstile | undefined
}

type Reglages<Raison extends string> = {
  lireSaisie: (brut: unknown) => Lecture<object>
  /** Ce que dit le bouton pendant l'envoi. */
  enCours: string
  /** Ce qu'on dit quand le club refuse, en plus du refus des robots. */
  refus: Record<Raison, string>
  apresRefus?: (raison: Raison | 'robot') => Promise<void> | void
  /** Appelé quand c'est enregistré. Le bouton reste désactivé. */
  reussi: (corps: unknown) => void
}

const ATTENTE_DU_JETON = 10_000

export function equiper<Raison extends string = never>(
  formulaire: HTMLFormElement,
  { lireSaisie, enCours, refus, apresRefus, reussi }: Reglages<Raison>,
) {
  const telephone = formulaire.dataset.telephone ?? ''
  const message = formulaire.querySelector<HTMLElement>('[data-message]')!
  const bouton = formulaire.querySelector<HTMLButtonElement>('button[type="submit"]')!
  const zonesDErreur = [...formulaire.querySelectorAll<HTMLElement>('[id^="erreur-"]')].map(
    (zone) => ({ nom: zone.id.slice('erreur-'.length), zone }),
  )
  const champs = (nom: string) => [
    ...formulaire.querySelectorAll<HTMLInputElement>(`[name="${nom}"]`),
  ]

  const lire = () => ({
    ...Object.fromEntries(new FormData(formulaire)),
    ...Object.fromEntries(
      [...formulaire.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')].map((une) => [
        une.name,
        une.checked,
      ]),
    ),
  })

  function marquer(nom: string, zone: HTMLElement, erreur = '') {
    zone.textContent = erreur
    for (const champ of champs(nom)) {
      if (champ.type !== 'radio') champ.setAttribute('aria-invalid', String(Boolean(erreur)))
    }
  }

  function montrerLesErreurs(erreurs: Erreurs) {
    for (const { nom, zone } of zonesDErreur) marquer(nom, zone, erreurs[nom])
    const premier = zonesDErreur.find(({ nom }) => erreurs[nom])
    if (premier) champs(premier.nom)[0]?.focus()
  }

  const erreursDe = (lue: Lecture<object>): Erreurs => (lue.ok ? {} : lue.erreurs)

  /** Une erreur affichée s'efface dès qu'elle est corrigée. Aucune n'apparaît pendant la frappe. */
  formulaire.addEventListener('input', () => {
    const erreurs = erreursDe(lireSaisie(lire()))
    for (const { nom, zone } of zonesDErreur) if (!erreurs[nom]) marquer(nom, zone)
  })

  const prendreLeJeton = protegerDesRobots(formulaire)

  formulaire.noValidate = true
  formulaire.addEventListener('submit', async (evenement) => {
    evenement.preventDefault()
    if (bouton.disabled) return
    message.textContent = ''
    const saisie = lire()
    const lue = lireSaisie(saisie)
    montrerLesErreurs(erreursDe(lue))
    if (!lue.ok) return

    const texte = bouton.textContent
    bouton.disabled = true
    bouton.textContent = enCours
    if (!(await envoyer(saisie))) {
      bouton.disabled = false
      bouton.textContent = texte
    }
  })

  /** Vrai si c'est enregistré. */
  async function envoyer(saisie: object): Promise<boolean> {
    try {
      const reponse = await fetch(formulaire.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...saisie, jeton: await prendreLeJeton() }),
      })
      if (reponse.ok) {
        reussi(await reponse.json())
        return true
      }
      if (reponse.status === 429) {
        message.textContent = 'Trop d’essais d’affilée. Attends une minute, puis réessaie.'
        return false
      }
      if (reponse.status >= 500) throw new Error()
      const recu = (await reponse.json()) as Refus<Raison>
      if ('erreurs' in recu) {
        montrerLesErreurs(recu.erreurs)
        return false
      }
      message.textContent =
        recu.raison === 'robot'
          ? `La vérification anti-robots n’est pas passée. Réessaie, ou appelle-nous au ${telephone}.`
          : refus[recu.raison]
      await apresRefus?.(recu.raison)
    } catch {
      message.textContent = navigator.onLine
        ? `Pas de connexion avec le club. Rien n’est perdu : réessaie, ou appelle-nous au ${telephone}.`
        : 'Pas de connexion à Internet. Rien n’est perdu : réessaie dès qu’elle revient.'
    }
    return false
  }

  /** Revenue par le bouton « Précédent » : la page a vieilli, le bouton était resté bloqué. */
  addEventListener('pageshow', ({ persisted }) => {
    if (persisted) location.reload()
  })
  bouton.disabled = false
}

/** Turnstile, chargé au premier geste dans le formulaire, invisible pour presque tout le monde. */
function protegerDesRobots(formulaire: HTMLFormElement): () => Promise<string | undefined> {
  const { cle } = formulaire.dataset
  let widget: string | undefined
  let jeton: string | undefined
  let donnerLeJeton: ((jeton?: string) => void) | undefined
  if (!cle) return async () => undefined

  function charger() {
    const script = document.createElement('script')
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.onload = () => {
      widget = globalThis.turnstile?.render(formulaire.querySelector('[data-robots]')!, {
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
  formulaire.addEventListener('focusin', charger, { once: true })

  /** Un jeton ne sert qu'une fois. */
  return async () => {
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
}
