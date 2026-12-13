import { lireAdresse } from '@/images/adresses'
import { servirImage } from '@/images/servir'
import { obtenirLiaisons } from '@/liaisons'

export const dynamic = 'force-dynamic'

type Adresse = { params: Promise<{ largeur: string; version: string; fichier: string }> }

export async function GET(_requete: Request, { params }: Adresse): Promise<Response> {
  return servirImage(lireAdresse(await params), await obtenirLiaisons())
}
