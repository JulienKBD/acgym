import config from '@payload-config'
import { getPayload } from 'payload'
import { traiterReservation } from '../../../essai/formulaire'

export const POST = async (requete: Request) =>
  traiterReservation(await getPayload({ config }), requete)
