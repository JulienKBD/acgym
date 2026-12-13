import { getPayload, type Migration, type Payload } from 'payload'
import { afterAll } from 'vitest'
import { migrations } from '@/migrations'
import config, { eteindreCloudflare } from './payload.config'

/** Démarre Payload sur une base neuve, avec les mêmes migrations qu'en production. */
export async function demarrerPayload(): Promise<Payload> {
  const payload = await getPayload({ config })
  await payload.db.migrate({ migrations: migrations as unknown as Migration[] })
  afterAll(async () => {
    await payload.destroy()
    await eteindreCloudflare()
  })
  return payload
}
