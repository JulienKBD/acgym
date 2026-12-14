import type { CollectionConfig } from 'payload'
import { EVENEMENTS } from '../../mesures/evenements'
import { equipe } from '../acces'

const personne = () => false

/** Des compteurs par jour, remplis par `src/mesures/`. Affichés sur le tableau de bord. */
export const Mesures: CollectionConfig = {
  slug: 'mesures',
  typescript: { interface: 'Mesure' },
  labels: { singular: 'Mesure', plural: 'Mesures' },
  admin: { hidden: true },
  access: { read: equipe, create: personne, update: personne, delete: personne },
  indexes: [{ fields: ['jour', 'evenement', 'emplacement'], unique: true }],
  fields: [
    { name: 'jour', type: 'text', required: true },
    { name: 'evenement', type: 'select', required: true, options: [...EVENEMENTS] },
    // Vide plutôt qu'absent : pour SQLite, deux valeurs absentes ne sont jamais égales.
    { name: 'emplacement', type: 'text', defaultValue: '' },
    { name: 'nombre', type: 'number', required: true },
  ],
}
