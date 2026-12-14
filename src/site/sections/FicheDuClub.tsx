import { contenuDuSite } from '../contenu'
import { DonneesStructurees, leClub, photoDePartage } from '../referencement'

/** Invisible : la fiche du club pour Google. */
export async function FicheDuClub() {
  const site = await contenuDuSite()
  const [club, fermetures, { description, image }, { photo }] = await Promise.all([
    site.club(),
    site.fermetures(),
    site.seo(),
    site.accueil(),
  ])
  return (
    <DonneesStructurees
      donnees={leClub({
        club,
        fermetures,
        description,
        image: photoDePartage(image, photo)?.url,
        site: process.env.URL_SITE || '',
      })}
    />
  )
}
