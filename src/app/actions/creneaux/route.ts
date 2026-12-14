import config from '@payload-config'
import { getPayload } from 'payload'
import { creneauxDuClub } from '../../../essai/reserver'

export const dynamic = 'force-dynamic'

/** Lus en direct par le formulaire : la page, elle, vient du cache. */
export const GET = async () =>
  Response.json(await creneauxDuClub(await getPayload({ config }), new Date()))
