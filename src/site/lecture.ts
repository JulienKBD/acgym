import type { Payload } from 'payload'
import { PAGES, type PageDuMenu } from './navigation'
import { dateDuJour, jourReunion } from '../lib/temps'
import { EN_TETE_APERCU } from '../porte/entetes'
import type {
  Accueil,
  Article,
  Avis,
  BandeauPromo,
  Categorie,
  Coach,
  Cours,
  Fermeture,
  Formule,
  InfosClub,
  LaSalle,
  PagesLegales,
  Question,
  Seo,
} from '../payload-types'

const AVIS_AFFICHES = 12

/**
 * Le contenu du site, lu avec les droits de la personne qui regarde. Un visiteur ne reçoit que ce qui
 * est publié. L'équipe, connectée et en aperçu, reçoit aussi ce qui est en préparation.
 *
 * Un réglage jamais rempli revient vide : d'où les `Partial`, que chaque page doit prévoir.
 */
export async function ouvrirLecture(payload: Payload, entetes: Headers) {
  const demande = entetes.get(EN_TETE_APERCU) === '1'
  const user = demande ? (await payload.auth({ headers: entetes })).user : null
  const droits = { overrideAccess: false, user, draft: user !== null } as const
  const liste = { ...droits, pagination: false, sort: '_order' } as const

  const existe = async (collection: 'cours' | 'articles') =>
    (
      await payload.find({
        collection,
        ...droits,
        limit: 1,
        depth: 0,
        select: { slug: true } as object,
      })
    ).docs.length > 0

  return {
    apercu: demande ? (user ? 'brouillons' : 'deconnecte') : undefined,

    club: uneFois((): Promise<Partial<InfosClub>> =>
      payload.findGlobal({ slug: 'infos-club', ...droits }),
    ),
    accueil: uneFois((): Promise<Partial<Accueil>> =>
      payload.findGlobal({ slug: 'accueil', ...droits }),
    ),
    salle: uneFois((): Promise<Partial<LaSalle>> =>
      payload.findGlobal({ slug: 'la-salle', ...droits }),
    ),
    promo: uneFois((): Promise<Partial<BandeauPromo>> =>
      payload.findGlobal({ slug: 'bandeau-promo', ...droits }),
    ),
    seo: uneFois((): Promise<Partial<Seo>> => payload.findGlobal({ slug: 'seo', ...droits })),

    legal: uneFois((): Promise<Partial<PagesLegales>> =>
      payload.findGlobal({ slug: 'pages-legales', ...droits }),
    ),

    formules: uneFois(async (): Promise<Formule[]> =>
      complets((await payload.find({ collection: 'formules', ...liste })).docs, 'nom', 'prix'),
    ),

    avis: async ({ accueil = false } = {}): Promise<Avis[]> => {
      const { docs } = await payload.find({
        collection: 'avis',
        ...liste,
        limit: AVIS_AFFICHES,
        ...(accueil ? { where: { misEnAvant: { equals: true } } } : {}),
      })
      return complets(docs, 'prenom', 'note', 'texte')
    },

    coachs: async (): Promise<Coach[]> =>
      complets((await payload.find({ collection: 'coachs', ...liste })).docs, 'nom'),

    questions: async (page: Question['pages'][number]): Promise<Question[]> => {
      const { docs } = await payload.find({
        collection: 'faq',
        ...liste,
        where: { pages: { in: [page] } },
      })
      return complets(docs, 'question', 'reponse')
    },

    /** Du lundi matin au dimanche soir. */
    cours: async (): Promise<Cours[]> => {
      const { docs } = await payload.find({ collection: 'cours', ...liste, sort: 'rang' })
      return complets(docs, 'nom', 'jour', 'debut', 'fin')
    },

    /** Du plus récent au plus ancien, sans leur texte : il peut être long. */
    articles: async (): Promise<ResumeArticle[]> => {
      const { docs } = await payload.find({
        collection: 'articles',
        ...liste,
        sort: '-date',
        select: { contenu: false },
      })
      return complets(docs as ResumeArticle[], 'titre', 'slug', 'date')
    },

    article: async (slug: string): Promise<Article | undefined> => {
      const { docs } = await payload.find({
        collection: 'articles',
        ...droits,
        where: { slug: { equals: slug } },
        limit: 1,
      })
      return complets(docs, 'titre', 'contenu', 'date')[0]
    },

    categories: async (): Promise<Categorie[]> =>
      complets((await payload.find({ collection: 'categories', ...liste })).docs, 'slug'),

    /** Une page encore vide n'apparaît pas dans le menu. */
    pagesDuMenu: uneFois(async (): Promise<PageDuMenu[]> => {
      const [cours, articles] = await Promise.all([existe('cours'), existe('articles')])
      return PAGES.filter(
        ({ href }) => (cours || href !== '/planning') && (articles || href !== '/conseils'),
      )
    }),

    /** Réglage privé (il contient l'adresse de notification) : seule cette liste en sort. */
    aApporter: async (): Promise<string[]> =>
      (await payload.findGlobal({ slug: 'creneaux-essai' })).aApporter ?? [],

    /** En cours et à venir. */
    fermetures: async (): Promise<Fermeture[]> => {
      const aujourdhui = dateDuJour(jourReunion(new Date()))
      const { docs } = await payload.find({
        collection: 'fermetures',
        ...droits,
        pagination: false,
        sort: 'debut',
        where: {
          or: [
            { debut: { greater_than_equal: aujourdhui } },
            { fin: { greater_than_equal: aujourdhui } },
          ],
        },
      })
      return docs
    },
  } as const
}

export type ResumeArticle = Omit<Article, 'contenu'>

export type Lecture = Awaited<ReturnType<typeof ouvrirLecture>>

/** Le gabarit et la page demandent souvent la même chose. */
function uneFois<Valeur>(lire: () => Promise<Valeur>): () => Promise<Valeur> {
  let promesse: Promise<Valeur> | undefined
  return () => (promesse ??= lire())
}

/** Un brouillon peut être enregistré à moitié rempli : il attend d'être complet pour s'afficher. */
const complets = <Fiche>(fiches: Fiche[], ...obligatoires: (keyof Fiche)[]): Fiche[] =>
  fiches.filter((fiche) =>
    obligatoires.every((champ) => fiche[champ] !== null && fiche[champ] !== undefined),
  )
