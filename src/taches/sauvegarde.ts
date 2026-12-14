import { ajouterJours } from '../lib/temps'

const SEMAINES_GARDEES = 12
const LIGNES_PAR_LECTURE = 500
/** D1 refuse une instruction plus longue : la restauration échouerait. */
const TAILLE_MAX = 100_000

const nom = (jour: string) => `acgym-${jour}.sql`

/** Écrit la sauvegarde du jour, puis retire les trop anciennes. */
export async function sauvegarder(D1: D1Database, stockage: R2Bucket, jour: string) {
  const instructions = await exporter(D1)
  await stockage.put(nom(jour), `${instructions.join(';\n')};\n`)

  const limite = nom(ajouterJours(jour, -7 * SEMAINES_GARDEES))
  const { objects } = await stockage.list({ prefix: 'acgym-' })
  const perimees = objects.map(({ key }) => key).filter((key) => key < limite)
  if (perimees.length) await stockage.delete(perimees)

  const tropLongue = instructions.find((une) => new TextEncoder().encode(une).length > TAILLE_MAX)
  if (tropLongue) {
    throw new Error(`Sauvegarde faite, mais une ligne est trop longue : ${tropLongue.slice(0, 60)}`)
  }
}

type Objet = { type: string; name: string; sql: string }

/** Toute la base en SQL, à rejouer sur une base vide (docs/exploitation.md). */
export async function exporter(D1: D1Database): Promise<string[]> {
  const { results: objets } = await D1.prepare(
    `SELECT type, name, sql FROM sqlite_master
     WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite@_%' ESCAPE '@' AND name NOT LIKE '@_cf@_%' ESCAPE '@'
     ORDER BY type = 'table' DESC, name`,
  ).all<Objet>()

  const tables = objets.filter(({ type }) => type === 'table')
  const reste = objets.filter(({ type }) => type !== 'table')
  const lignes: string[] = []
  for (const { name } of tables) lignes.push(...(await lireTable(D1, name)))

  return [
    // Les tables se citent entre elles : les liens ne sont vérifiés qu'à la fin.
    'PRAGMA defer_foreign_keys = TRUE',
    ...tables.map(({ sql }) => sql),
    ...lignes,
    ...reste.map(({ sql }) => sql),
  ]
}

async function lireTable(D1: D1Database, table: string): Promise<string[]> {
  const instructions: string[] = []
  for (let debut = 0; ; debut += LIGNES_PAR_LECTURE) {
    const { results } = await D1.prepare(
      `SELECT * FROM ${citer(table)} ORDER BY rowid LIMIT ${LIGNES_PAR_LECTURE} OFFSET ${debut}`,
    ).all()
    for (const ligne of results) {
      const colonnes = Object.keys(ligne).map(citer).join(', ')
      const valeurs = Object.values(ligne).map(enSql).join(', ')
      instructions.push(`INSERT INTO ${citer(table)} (${colonnes}) VALUES (${valeurs})`)
    }
    if (results.length < LIGNES_PAR_LECTURE) return instructions
  }
}

const citer = (nom: string) => `"${nom.replaceAll('"', '""')}"`

function enSql(valeur: unknown): string {
  if (valeur === null) return 'NULL'
  if (typeof valeur === 'number') return String(valeur)
  if (typeof valeur === 'string') return `'${valeur.replaceAll("'", "''")}'`
  throw new Error(`Valeur impossible à sauvegarder : ${typeof valeur}`)
}
