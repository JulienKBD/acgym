import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { sqliteD1Adapter } from '@payloadcms/db-d1-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { r2Storage } from '@payloadcms/storage-r2'
import { fr } from '@payloadcms/translations/languages/fr'
import { buildConfig } from 'payload'
import type { Liaisons } from '../liaisons'
import { creerMedias } from './collections/Medias'
import { Utilisateurs } from './collections/Utilisateurs'
import { journalJson } from './journal'

const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

export const construireConfig = ({ D1, R2 }: Liaisons) =>
  buildConfig({
    secret: process.env.PAYLOAD_SECRET ?? '',
    admin: {
      user: Utilisateurs.slug,
      // Un thème fixe évite le script en ligne que Payload ajoute pour deviner celui du visiteur.
      theme: 'light',
      // Le réglage d'origine envoie une empreinte de l'email de chaque employé à gravatar.com.
      avatar: 'default',
      importMap: { baseDir: src },
      meta: { titleSuffix: ' · AC GYM' },
    },
    i18n: { supportedLanguages: { fr }, fallbackLanguage: 'fr' },
    collections: [creerMedias(R2), Utilisateurs],
    editor: lexicalEditor(),
    graphQL: { disable: true },
    telemetry: false,
    logger: process.env.NODE_ENV === 'production' ? journalJson : undefined,
    // La limite utile, avec un message clair, est dans Medias. Celle-ci protège la mémoire du Worker.
    upload: { limits: { fileSize: 30_000_000 }, abortOnLimit: true },
    db: sqliteD1Adapter({
      binding: D1,
      migrationDir: path.join(src, 'migrations'),
      // Le schéma ne change que par migration, en local comme en production.
      push: false,
    }),
    typescript: { outputFile: path.join(src, 'payload-types.ts') },
    plugins: [r2Storage({ bucket: R2, collections: { medias: true } })],
  })
