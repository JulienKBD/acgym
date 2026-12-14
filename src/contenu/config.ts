import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { sqliteD1Adapter } from '@payloadcms/db-d1-sqlite'
import { r2Storage } from '@payloadcms/storage-r2'
import { fr } from '@payloadcms/translations/languages/fr'
import { buildConfig } from 'payload'
import { courriels } from '../courriel'
import type { Liaisons } from '../liaisons'
import { Avis } from './collections/Avis'
import { Coachs } from './collections/Coachs'
import { Articles, Categories } from './collections/Conseils'
import { DemandesEssai } from './collections/DemandesEssai'
import { Faq } from './collections/Faq'
import { Formules } from './collections/Formules'
import { creerMedias } from './collections/Medias'
import { Messages } from './collections/Messages'
import { Mesures } from './collections/Mesures'
import { Cours, Fermetures, TypesCours } from './collections/Planning'
import { Utilisateurs } from './collections/Utilisateurs'
import { Videos } from './collections/Videos'
import { IDENTITE, LIBELLES, simplifierLesEcrans } from './ecrans/presentation'
import { editeur } from './editeur'
import { journalJson } from './journal'
import { rafraichirLeSite } from './rafraichir'
import { Accueil } from './reglages/Accueil'
import { BandeauPromo } from './reglages/BandeauPromo'
import { CreneauxEssai } from './reglages/CreneauxEssai'
import { InfosClub } from './reglages/InfosClub'
import { LaSalle } from './reglages/LaSalle'
import { PagesLegales } from './reglages/PagesLegales'
import { Seo } from './reglages/Seo'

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
      dateFormat: 'dd/MM/yyyy HH:mm',
      ...IDENTITE,
    },
    // Le maximum que Cloudflare accepte en production. Avec le réglage d'origine (600 000), tout marche
    // en local mais personne ne peut se connecter en ligne.
    auth: { passwordHashIterations: 100_000 },
    i18n: { supportedLanguages: { fr }, fallbackLanguage: 'fr', translations: { fr: LIBELLES } },
    // Le menu de l'admin suit cet ordre, du plus quotidien au plus rare.
    collections: [
      DemandesEssai,
      Messages,
      Cours,
      TypesCours,
      Fermetures,
      Formules,
      Avis,
      Faq,
      Coachs,
      Articles,
      Categories,
      creerMedias(R2),
      Videos,
      Utilisateurs,
      Mesures,
    ],
    globals: [CreneauxEssai, BandeauPromo, Accueil, LaSalle, InfosClub, Seo, PagesLegales],
    editor: editeur,
    email: courriels,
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
    plugins: [
      r2Storage({ bucket: R2, collections: { medias: true, videos: true } }),
      rafraichirLeSite,
      simplifierLesEcrans,
    ],
  })
