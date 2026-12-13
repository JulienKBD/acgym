import {
  afficherDate,
  afficherHeure,
  jourDeSemaine,
  jourReunion,
  JOURS,
  minutes,
  minutesReunion,
} from './temps'
import type { Jour } from './temps'

export type Horaire = { jours: Jour[]; ouverture: string; fermeture: string }
type Fermeture = { motif: string; debut: string; fin?: string | null }

/** De… à…, en minutes depuis minuit. Une ouverture qui passe minuit dépasse 1 440. */
type Plage = [debut: number, fin: number]

/** Ce qu'il faut pour savoir si le club est ouvert. Envoyé tel quel au navigateur. */
export type Ouverture = {
  semaine: Partial<Record<Jour, Plage[]>>
  /** Premier et dernier jour compris. */
  fermetures: { motif: string; debut: string; fin: string }[]
}

export type Etat =
  | { ouvert: true; jusqua: string }
  | { ouvert: false; motif: string | undefined; ouvre: string | undefined }

const JOURNEE = 24 * 60
/** Au-delà, le site ne promet plus de date de retour. */
const JOURS_REGARDES = 60

export function preparerOuverture(horaires: Horaire[], fermetures: Fermeture[]): Ouverture {
  const semaine: Ouverture['semaine'] = {}
  for (const { jours, ouverture, fermeture } of horaires) {
    const debut = minutes(ouverture)
    const fin = minutes(fermeture)
    for (const jour of jours) {
      ;(semaine[jour] ??= []).push([debut, fin > debut ? fin : fin + JOURNEE])
    }
  }
  for (const plages of Object.values(semaine)) plages.sort(([a], [b]) => a - b)

  return {
    semaine,
    fermetures: fermetures.map(({ motif, debut, fin }) => ({
      motif,
      debut: debut.slice(0, 10),
      fin: (fin ?? debut).slice(0, 10),
    })),
  }
}

/** `null` tant que le club n'a pas rempli ses horaires. */
export function etat(ouverture: Ouverture, instant: Date): Etat | null {
  if (Object.keys(ouverture.semaine).length === 0) return null

  const jour = jourReunion(instant)
  const maintenant = minutesReunion(instant)
  const enCours = plagesVecues(ouverture, jour).find(
    ([debut, fin]) => debut <= maintenant && maintenant < fin,
  )
  return enCours
    ? { ouvert: true, jusqua: enHeure(enCours[1]) }
    : {
        ouvert: false,
        motif: fermetureDu(ouverture, jour)?.motif,
        ouvre: prochaineOuverture(ouverture, jour, maintenant),
      }
}

export function direEtat(ouverture: Ouverture, instant: Date): string {
  const actuel = etat(ouverture, instant)
  if (!actuel) return ''
  if (actuel.ouvert) return `Ouvert en ce moment, jusqu’à ${actuel.jusqua}.`
  const { motif, ouvre } = actuel
  const ferme = motif ? `Fermé aujourd’hui : ${motif}.` : 'Fermé.'
  return ouvre ? `${ferme} On ouvre ${ouvre}.` : ferme
}

/** Pour chaque heure du jour, de 0 à 23 : le club est-il ouvert, au moins un moment ? */
export function heuresAllumees(ouverture: Ouverture, instant: Date): boolean[] {
  const plages = plagesVecues(ouverture, jourReunion(instant))
  return Array.from({ length: 24 }, (_, heure) =>
    plages.some(([debut, fin]) => debut < (heure + 1) * 60 && fin > heure * 60),
  )
}

/** « Du lundi au vendredi » · « de 5h à 22h », une ligne par groupe de jours aux mêmes heures. */
export function resumerHoraires(horaires: Horaire[]): { jours: string; heures: string }[] {
  const { semaine } = preparerOuverture(horaires, [])
  const groupes = new Map<string, Jour[]>()
  for (const jour of JOURS) {
    const plages = semaine[jour]
    if (!plages) continue
    const heures = plages
      .map(([debut, fin]) => `de ${enHeure(debut)} à ${enHeure(fin)}`)
      .join(' et ')
    groupes.set(heures, [...(groupes.get(heures) ?? []), jour])
  }
  return [...groupes].map(([heures, jours]) => ({ jours: nommer(jours), heures }))
}

function nommer(jours: Jour[]): string {
  if (jours.length === JOURS.length) return 'Tous les jours'
  const [premier, dernier] = [jours[0]!, jours.at(-1)!]
  const seSuivent = JOURS.indexOf(dernier) - JOURS.indexOf(premier) === jours.length - 1
  const noms =
    seSuivent && jours.length > 2
      ? `du ${premier} au ${dernier}`
      : new Intl.ListFormat('fr').format(jours)
  return noms.charAt(0).toUpperCase() + noms.slice(1)
}

const enHeure = (mins: number) =>
  afficherHeure(
    [Math.floor(mins / 60) % 24, mins % 60].map((n) => String(n).padStart(2, '0')).join(':'),
  )

const ajouterJours = (jour: string, nombre: number) =>
  new Date(Date.parse(jour) + nombre * JOURNEE * 60_000).toISOString().slice(0, 10)

const fermetureDu = ({ fermetures }: Ouverture, jour: string) =>
  fermetures.find(({ debut, fin }) => debut <= jour && jour <= fin)

const plagesDu = (ouverture: Ouverture, jour: string): Plage[] =>
  fermetureDu(ouverture, jour) ? [] : (ouverture.semaine[jourDeSemaine(jour)] ?? [])

/** Les plages du jour, plus la fin de soirée de la veille. */
const plagesVecues = (ouverture: Ouverture, jour: string): Plage[] => [
  ...plagesDu(ouverture, ajouterJours(jour, -1)).map(([debut, fin]): Plage => [
    debut - JOURNEE,
    fin - JOURNEE,
  ]),
  ...plagesDu(ouverture, jour),
]

/** « à 4h », « demain à 4h », « lundi à 4h » ou « le 11 janvier à 4h ». */
function prochaineOuverture(
  ouverture: Ouverture,
  aujourdhui: string,
  maintenant: number,
): string | undefined {
  for (let decalage = 0; decalage <= JOURS_REGARDES; decalage++) {
    const jour = ajouterJours(aujourdhui, decalage)
    const suivante = plagesDu(ouverture, jour).find(([debut]) => decalage > 0 || debut > maintenant)
    if (!suivante) continue
    const heure = `à ${enHeure(suivante[0])}`
    if (decalage === 0) return heure
    if (decalage === 1) return `demain ${heure}`
    if (decalage < 7) return `${jourDeSemaine(jour)} ${heure}`
    return `le ${afficherDate(jour)} ${heure}`
  }
}
