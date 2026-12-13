import { construireConfig } from './contenu/config'
import { obtenirLiaisons } from './liaisons'

export default construireConfig(await obtenirLiaisons())
