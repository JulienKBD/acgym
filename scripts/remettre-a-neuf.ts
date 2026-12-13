/**
 * Efface la base et la recrée avec les données de départ du club : sur cet ordinateur, ou sur les
 * aperçus. Jamais en production.
 */
import { getPayload, type Migration } from 'payload'
import { construireConfig } from '../src/contenu/config'
import { obtenirLiaisons } from '../src/liaisons'
import { migrations } from '../src/migrations'
import { viderLaBase } from './base'
import { amorcer } from './donnees/amorcer'

if (process.env.DONNEES === 'production') {
  throw new Error('Refusé : cette commande effacerait les données du club.')
}

const liaisons = await obtenirLiaisons()
await viderLaBase(liaisons.D1)
const payload = await getPayload({ config: construireConfig(liaisons) })
await payload.db.migrate({ migrations: migrations as unknown as Migration[] })
await amorcer(payload)
console.log('Base remise à neuf, avec les données de départ du club.')
process.exit(0)
