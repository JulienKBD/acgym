import config from '@payload-config'
import { getPayload } from 'payload'
import { traiterMesure } from '../../../mesures/mesures'

export const POST = async (requete: Request) => traiterMesure(await getPayload({ config }), requete)
