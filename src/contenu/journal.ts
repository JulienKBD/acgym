import type { PayloadLogger } from 'payload'

type Entree = object | string

const ligne =
  (niveau: string, ecrire: (texte: string) => void) => (entree: Entree, texte?: string) =>
    ecrire(
      JSON.stringify(
        typeof entree === 'string'
          ? { level: niveau, msg: entree }
          : { level: niveau, ...entree, msg: texte ?? (entree as { msg?: string }).msg },
        erreurLisible,
      ),
    )

/** JSON.stringify(new Error()) donne « {} » : on garde ce qui sert à comprendre la panne. */
const erreurLisible = (_cle: string, valeur: unknown) =>
  valeur instanceof Error
    ? { name: valeur.name, message: valeur.message, stack: valeur.stack, cause: valeur.cause }
    : valeur

/**
 * Journal en JSON, une ligne par événement, lisible dans Cloudflare (Workers Logs).
 * Le journal par défaut de Payload (pino-pretty) ne fonctionne pas sur Workers.
 */
export const journalJson = {
  level: 'info',
  trace: () => {},
  debug: () => {},
  info: ligne('info', console.log),
  warn: ligne('warn', console.warn),
  error: ligne('error', console.error),
  fatal: ligne('fatal', console.error),
  silent: () => {},
} as unknown as PayloadLogger
