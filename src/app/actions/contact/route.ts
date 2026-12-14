import config from '@payload-config'
import { getPayload } from 'payload'
import { traiterMessage } from '../../../contact/traiter'

export const POST = async (requete: Request) =>
  traiterMessage(await getPayload({ config }), requete)
