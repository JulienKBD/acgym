import { readFileSync } from 'node:fs'
import { getPayload, handleEndpoints, type File, type Migration, type Payload } from 'payload'
import { afterAll } from 'vitest'
import { migrations } from '@/migrations'
import type { Role } from '@/contenu/acces'
import type { Utilisateur } from '@/payload-types'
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

/** Les messages de saisie, tels que la personne les lit sous chaque champ. */
export async function erreursDe(operation: Promise<unknown>): Promise<Record<string, string>> {
  try {
    await operation
  } catch (erreur) {
    const { errors = [] } = (erreur as { data?: { errors?: { path: string; message: string }[] } })
      .data ?? { errors: [] }
    if (errors.length === 0) throw erreur
    return Object.fromEntries(errors.map(({ path, message }) => [path, message]))
  }
  return {}
}

export const MOT_DE_PASSE = 'un-mot-de-passe-long'

export type Membre = Utilisateur & { collection: 'utilisateurs' }

const creerMembre = async (payload: Payload, role: Role): Promise<Membre> => ({
  ...(await payload.create({
    collection: 'utilisateurs',
    data: { email: `${role}@exemple.re`, password: MOT_DE_PASSE, role },
  })),
  collection: 'utilisateurs',
})

/** Un compte par rôle. `admin` d'abord : le premier compte d'une base l'est toujours. */
export async function creerEquipe(payload: Payload): Promise<Record<Role, Membre>> {
  return {
    admin: await creerMembre(payload, 'admin'),
    gerant: await creerMembre(payload, 'gerant'),
    accueil: await creerMembre(payload, 'accueil'),
  }
}

/** Le cookie que reçoit un navigateur en se connectant au back-office. */
export async function seConnecter(role: Role): Promise<string> {
  const reponse = await handleEndpoints({
    config,
    request: new Request('http://localhost/api/utilisateurs/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `${role}@exemple.re`, password: MOT_DE_PASSE }),
    }),
  })
  return reponse.headers.get('Set-Cookie')?.split(';')[0] ?? ''
}

/** Une photo de `tests/images`, telle que Payload la reçoit d'un navigateur. */
export function photo(fichier: string, name = fichier): File {
  const data = readFileSync(`tests/images/${fichier}`)
  const mimetype = fichier.endsWith('.png') ? 'image/png' : 'image/jpeg'
  return { data, name, mimetype, size: data.length }
}

/** Le début d'un MP4, avec le nom du codec de ses images. */
export function video(codec = 'avc1', name = 'visite.mp4', taille = 200): File {
  const data = Buffer.alloc(taille)
  data.writeUInt32BE(24, 0)
  data.write('ftypisom', 4, 'latin1')
  data.write('isomiso2', 16, 'latin1')
  data.write(codec, 60, 'latin1')
  return { data, name, mimetype: 'video/mp4', size: taille }
}
