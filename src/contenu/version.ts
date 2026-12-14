import { createHash } from 'node:crypto'
import type { CollectionBeforeChangeHook, TextField } from 'payload'

const calculer: CollectionBeforeChangeHook = ({ data, req }) =>
  req.file
    ? { ...data, version: createHash('md5').update(req.file.data).digest('hex').slice(0, 12) }
    : data

/**
 * Début de l'empreinte MD5 du fichier, que R2 calcule aussi de son côté. Elle figure dans l'adresse :
 * un fichier remplacé change donc d'adresse.
 */
export const versionDuFichier = {
  calculer,
  champ: {
    name: 'version',
    type: 'text',
    access: { create: () => false, update: () => false },
    admin: { hidden: true },
  } satisfies TextField as TextField,
}
