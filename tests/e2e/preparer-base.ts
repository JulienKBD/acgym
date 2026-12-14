/** Remplit la base des tests e2e : schéma, données de départ du club, comptes de l'équipe, une photo. */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { getPayload, type Migration } from 'payload'
import { getPlatformProxy } from 'wrangler'
import { amorcer } from '../../scripts/donnees/amorcer'
import { construireConfig } from '../../src/contenu/config'
import { migrations } from '../../src/migrations'
import { COMPTES, DOSSIER_DES_DONNEES } from './reglages'

const cloudflare = await getPlatformProxy<Cloudflare.Env>({
  // `wrangler dev --persist-to X` range ses données dans X/v3.
  persist: { path: path.join(DOSSIER_DES_DONNEES, 'v3') },
  remoteBindings: false,
})

const payload = await getPayload({ config: construireConfig(cloudflare.env) })
await payload.db.migrate({ migrations: migrations as unknown as Migration[] })
await amorcer(payload)

await payload.updateGlobal({
  slug: 'creneaux-essai',
  data: { emailNotification: 'essais@exemple.re' },
})

for (const data of Object.values(COMPTES)) {
  await payload.create({ collection: 'utilisateurs', data })
}

const data = readFileSync('tests/images/paysage.jpg')
await payload.create({
  collection: 'medias',
  data: { alt: 'Espace musculation', cadrage: 'centre' },
  file: { data, name: 'espace-musculation.jpg', mimetype: 'image/jpeg', size: data.length },
})

await payload.destroy()
await cloudflare.dispose()
process.exit(0)
