import config from '@payload-config'
import { getPayload } from 'payload'
import { evenement, lireNomDeFichier } from '../../../../essai/agenda'
import { adresseDuClub } from '../../../../site/navigation'

/** Une vraie adresse plutôt qu'un fichier créé par le navigateur : les iPhone l'ouvrent mieux. */
export async function GET(_requete: Request, { params }: { params: Promise<{ fichier: string }> }) {
  const debut = lireNomDeFichier((await params).fichier)
  if (!debut) return new Response('Créneau inconnu', { status: 404 })

  const payload = await getPayload({ config })
  const [club, { duree, aApporter }] = await Promise.all([
    payload.findGlobal({ slug: 'infos-club' }),
    payload.findGlobal({ slug: 'creneaux-essai' }),
  ])
  return new Response(
    evenement({
      debut,
      duree,
      adresse: adresseDuClub(club),
      aApporter: aApporter ?? [],
      cree: new Date(),
    }),
    {
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': 'inline; filename="essai-ac-gym.ics"',
      },
    },
  )
}
