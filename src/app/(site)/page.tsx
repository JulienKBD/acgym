import { preparerOuverture } from '../../lib/ouverture'
import { contenuDuSite } from '../../site/contenu'
import { ApercuFormules } from '../../site/sections/ApercuFormules'
import { AvisDesMembres } from '../../site/sections/AvisDesMembres'
import { Chiffres } from '../../site/sections/Chiffres'
import { Equipe } from '../../site/sections/Equipe'
import { Etapes } from '../../site/sections/Etapes'
import { FicheDuClub } from '../../site/sections/FicheDuClub'
import { Final } from '../../site/sections/Final'
import { Haut } from '../../site/sections/Haut'
import { Objectifs } from '../../site/sections/Objectifs'
import { Questions } from '../../site/sections/Questions'
import { Zones } from '../../site/sections/Zones'

/** Chaque partie disparaît si le club la décoche, ou tant qu'elle n'a pas de contenu. */
export default async function Accueil() {
  const site = await contenuDuSite()
  const [club, accueil, salle, fermetures, formules, avis, coachs, questions] = await Promise.all([
    site.club(),
    site.accueil(),
    site.salle(),
    site.fermetures(),
    site.formules(),
    site.avis({ accueil: true }),
    site.coachs(),
    site.questions('accueil'),
  ])
  const { sections, objectifs, etapes, chiffres } = accueil
  const ouverture = preparerOuverture(club.horaires ?? [], fermetures)
  const affichee = (section: keyof NonNullable<typeof sections>, contenu?: unknown[] | null) =>
    sections?.[section] !== false && Boolean(contenu?.length)

  return (
    <>
      <Haut accueil={accueil} club={club} ouverture={ouverture} />
      {sections?.chiffres !== false && <Chiffres chiffres={chiffres} club={club} />}
      {affichee('objectifs', objectifs) && <Objectifs objectifs={objectifs!} />}
      {affichee('zones', salle.zones) && <Zones zones={salle.zones!} />}
      {affichee('etapes', etapes) && <Etapes etapes={etapes!} />}
      {affichee('avis', avis) && <AvisDesMembres avis={avis} />}
      {affichee('formules', formules) && <ApercuFormules formules={formules} />}
      {affichee('equipe', coachs) && <Equipe coachs={coachs} />}
      {affichee('faq', questions) && <Questions questions={questions} />}
      <Final club={club} />
      <FicheDuClub />
    </>
  )
}
