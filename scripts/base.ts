/** Supprime toutes les tables. La commande `migrate:fresh` de Payload ne fonctionne pas sur D1. */
export async function viderLaBase(D1: D1Database) {
  const { results } = await D1.prepare(
    `SELECT tables.name, liens."table" AS cible
     FROM sqlite_master AS tables LEFT JOIN pragma_foreign_key_list(tables.name) AS liens
     WHERE tables.type = 'table' AND tables.name NOT GLOB 'sqlite_*' AND tables.name NOT GLOB '_cf_*'`,
  ).all<{ name: string; cible: string | null }>()

  const ordre = dependantesDAbord(results)
  if (ordre.length === 0) return
  await D1.batch([
    D1.prepare('PRAGMA defer_foreign_keys = ON'),
    ...ordre.map((table) => D1.prepare(`DROP TABLE "${table}"`)),
  ])
}

/** SQLite refuse de supprimer une table tant qu'une autre, encore présente, y fait référence. */
function dependantesDAbord(liens: { name: string; cible: string | null }[]): string[] {
  const restantes = new Map<string, Set<string>>()
  for (const { name, cible } of liens) {
    const cibles = restantes.get(name) ?? new Set()
    if (cible && cible !== name) cibles.add(cible)
    restantes.set(name, cibles)
  }

  const ordre: string[] = []
  while (restantes.size > 0) {
    const visees = new Set([...restantes.values()].flatMap((cibles) => [...cibles]))
    const libre = [...restantes.keys()].find((table) => !visees.has(table))
    if (!libre) throw new Error(`Références en boucle entre ${[...restantes.keys()].join(', ')}`)
    ordre.push(libre)
    restantes.delete(libre)
  }
  return ordre
}
