import type { CollectionConfig } from 'payload'
import { direction, equipe } from '../acces'
import { champCase } from '../champs'

const recu = { access: { update: () => false }, admin: { readOnly: true } }

/** Le formulaire de contact du site. Données personnelles : jamais lisibles par un visiteur. */
export const Messages: CollectionConfig = {
  slug: 'messages',
  labels: { singular: 'Message', plural: 'Messages' },
  defaultSort: '-createdAt',
  admin: {
    useAsTitle: 'prenom',
    defaultColumns: ['prenom', 'message', 'reponse', 'traite', 'createdAt'],
    group: 'Séances d’essai',
    description: 'Envoyés depuis la page Contact. Effacés tout seuls au bout d’un an.',
  },
  // Seul le site en crée (`src/contact/traiter.ts`).
  access: { read: equipe, create: () => false, update: equipe, delete: direction },
  fields: [
    { name: 'prenom', label: 'Prénom', type: 'text', required: true, ...recu },
    { name: 'reponse', label: 'Où répondre', type: 'text', required: true, ...recu },
    { name: 'message', label: 'Message', type: 'textarea', required: true, ...recu },
    champCase({ name: 'traite', label: 'J’ai répondu', admin: { position: 'sidebar' } }),
  ],
}
