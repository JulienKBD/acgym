/** Le formulaire de contact. Tout le travail est dans `src/formulaires`. */
import { lireMessage } from '../contact/saisie'
import { equiper } from '../formulaires/navigateur'

const formulaire = document.querySelector<HTMLFormElement>('form[action="/actions/contact"]')!
const envoye = document.querySelector<HTMLElement>('[data-envoye]')!

equiper(formulaire, {
  lireSaisie: lireMessage,
  enCours: 'Envoi en cours…',
  refus: {},
  reussi: () => {
    formulaire.hidden = true
    envoye.hidden = false
    envoye.focus()
  },
})
