/** Remplit un site vide avec les données de départ du club. Ne touche à rien de ce qui est déjà rempli. */
import { getPayload } from 'payload'
import { construireConfig } from '../src/contenu/config'
import { obtenirLiaisons } from '../src/liaisons'
import { amorcer } from './donnees/amorcer'

const payload = await getPayload({ config: construireConfig(await obtenirLiaisons()) })
await amorcer(payload)
console.log('Données de départ en place.')
process.exit(0)
