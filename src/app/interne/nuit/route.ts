import { getCloudflareContext } from '@opennextjs/cloudflare'
import config from '@payload-config'
import { getPayload } from 'payload'
import { travaillerLaNuit } from '../../../taches/nuit'

/** Réservé au déclencheur de Cloudflare : la porte d'entrée refuse `/interne` à tout visiteur. */
export async function POST() {
  const { env } = getCloudflareContext()
  const echecs = await travaillerLaNuit(
    await getPayload({ config }),
    env as Cloudflare.Env,
    new Date(),
  )
  return Response.json({ echecs }, { status: echecs.length ? 500 : 200 })
}
