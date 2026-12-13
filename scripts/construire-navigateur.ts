/**
 * Les petits scripts du site public : `src/navigateur/*.ts` → `public/js/<nom>-<empreinte>.js`.
 * L'empreinte change avec le contenu, ce qui permet aux navigateurs de garder le fichier un an.
 */
import { rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { build } from 'esbuild'

const SORTIE = 'public/js'

await rm(SORTIE, { recursive: true, force: true })

const { metafile } = await build({
  entryPoints: ['src/navigateur/*.ts'],
  outdir: SORTIE,
  entryNames: '[name]-[hash]',
  bundle: true,
  minify: true,
  format: 'esm',
  // Les téléphones de moins de cinq ans environ. Plus vieux : le site marche, sans l'heure en direct.
  target: ['chrome103', 'firefox115', 'safari15.4'],
  metafile: true,
})

const adresses = Object.entries(metafile.outputs).flatMap(([fichier, { entryPoint }]) =>
  entryPoint
    ? [[path.basename(entryPoint, '.ts'), `/${path.relative('public', fichier)}`] as const]
    : [],
)
await writeFile(
  'src/navigateur/manifeste.json',
  `${JSON.stringify(Object.fromEntries(adresses), null, 2)}\n`,
)
console.log(adresses.map(([, adresse]) => adresse).join('\n'))
