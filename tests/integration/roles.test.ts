import type { CollectionSlug, GlobalSlug, Payload } from 'payload'
import { beforeAll, describe, expect, test } from 'vitest'
import type { Role } from '@/contenu/acces'
import { creerEquipe, demarrerPayload, MOT_DE_PASSE, photo, video, type Membre } from './aides'

/**
 * Qui a le droit de quoi (cahier des charges, sections 6 et 7) :
 * L lire · P lire seulement ce qui est publié · C créer · M modifier · S supprimer · - rien.
 * Chaque case est vérifiée par de vraies opérations, avec les droits de la personne.
 */
const QUI = ['visiteur', 'accueil', 'gerant', 'admin'] as const

const CONTENUS = {
  //                visiteur  accueil  gerant  admin
  formules: ['P', 'L', 'LCMS', 'LCMS'],
  avis: ['P', 'LCMS', 'LCMS', 'LCMS'],
  faq: ['P', 'LCMS', 'LCMS', 'LCMS'],
  coachs: ['P', 'L', 'LCMS', 'LCMS'],
  cours: ['P', 'LCMS', 'LCMS', 'LCMS'],
  'types-cours': ['L', 'LCMS', 'LCMS', 'LCMS'],
  fermetures: ['L', 'LCMS', 'LCMS', 'LCMS'],
  articles: ['P', 'LCMS', 'LCMS', 'LCMS'],
  categories: ['L', 'LCMS', 'LCMS', 'LCMS'],
  medias: ['L', 'LCM', 'LCMS', 'LCMS'],
  'demandes-essai': ['-', 'LCM', 'LCMS', 'LCMS'],
  // Arrivent par le formulaire de contact seulement.
  messages: ['-', 'LM', 'LMS', 'LMS'],
  videos: ['L', 'L', 'LCMS', 'LCMS'],
  // Remplies par le site seulement.
  mesures: ['-', 'L', 'L', 'L'],
  // Les comptes des autres. Ce que chacun peut faire du sien est dans utilisateurs.test.ts.
  utilisateurs: ['-', '-', '-', 'LCMS'],
} satisfies Partial<Record<CollectionSlug, string[]>>

const REGLAGES = {
  'infos-club': ['P', 'L', 'LM', 'LM'],
  'bandeau-promo': ['P', 'L', 'LM', 'LM'],
  accueil: ['P', 'L', 'LM', 'LM'],
  'la-salle': ['P', 'L', 'LM', 'LM'],
  seo: ['L', 'L', 'LM', 'LM'],
  'pages-legales': ['L', 'L', 'LM', 'LM'],
  // Contient l'adresse qui reçoit les réservations.
  'creneaux-essai': ['-', 'L', 'LM', 'LM'],
} satisfies Record<GlobalSlug, string[]>

type Contenu = keyof typeof CONTENUS
type Reglage = keyof typeof REGLAGES

let payload: Payload
let equipe: Record<Role, Membre>
let typeDeCours: number

beforeAll(async () => {
  payload = await demarrerPayload()
  equipe = await creerEquipe(payload)
  typeDeCours = (await payload.create({ collection: 'types-cours', data: { nom: 'Cardio' } })).id
})

let numero = 0

/** De quoi créer un contenu valable de chaque sorte, différent à chaque appel. */
const exemple = (contenu: Contenu): Record<string, unknown> => {
  const nom = `Essai ${++numero}`
  const midi = '2026-12-25T12:00:00.000Z'
  const paragraphe = { type: 'paragraph', version: 1, children: [{ type: 'text', text: nom }] }
  return {
    formules: { nom, prix: 10, unite: 'mois', engagement: 'sans' },
    avis: { prenom: nom, note: 5, texte: nom, source: 'sur-place', accord: true },
    faq: { question: nom, reponse: nom, pages: ['accueil'] },
    coachs: { nom },
    cours: { nom, type: typeDeCours, jour: 'lundi', debut: '18h', fin: '19h', niveau: 'tous' },
    'types-cours': { nom },
    fermetures: { motif: nom, debut: midi },
    articles: {
      titre: nom,
      extrait: nom,
      date: midi,
      contenu: { root: { type: 'root', version: 1, children: [paragraphe] } },
    },
    categories: { nom },
    medias: { alt: nom, cadrage: 'centre' },
    'demandes-essai': { prenom: nom, telephone: '0692123456', creneau: midi, statut: 'reserve' },
    messages: { prenom: nom, reponse: '0692 12 34 56', message: nom },
    videos: { titre: nom },
    mesures: { jour: nom, evenement: 'cta_click', emplacement: '', nombre: 1 },
    utilisateurs: { email: `essai${numero}@exemple.re`, password: MOT_DE_PASSE, role: 'accueil' },
  }[contenu]
}

const aDesBrouillons = (contenu: Contenu) =>
  Boolean(payload.collections[contenu].config.versions?.drafts)

/** Crée un contenu. Sans `droits`, l'opération est toujours permise : elle prépare le test. */
async function creer(contenu: Contenu, statut: 'published' | 'draft', droits: object = {}) {
  const data = { ...exemple(contenu), ...(aDesBrouillons(contenu) && { _status: statut }) }
  const file = { medias: photo('petite.png'), videos: video() }[contenu as string]
  const { id } = await payload.create({
    collection: contenu,
    data,
    file,
    ...droits,
  } as unknown as Parameters<typeof payload.create>[0])
  return id as number
}

/** Vrai si l'opération aboutit, faux si elle est refusée. Toute autre erreur fait échouer le test. */
async function permis(operation: Promise<unknown>): Promise<boolean> {
  try {
    await operation
    return true
  } catch (erreur) {
    // 403 : interdit. 404 : le contenu n'existe pas pour cette personne.
    if ([403, 404].includes((erreur as { status?: number }).status ?? 0)) return false
    throw erreur
  }
}

const droitsDe = (qui: (typeof QUI)[number]) => ({
  overrideAccess: false,
  user: qui === 'visiteur' ? null : equipe[qui],
})

const lignes = <Nom extends string>(table: Record<Nom, string[]>) =>
  Object.entries<string[]>(table).flatMap(([nom, droits]) =>
    QUI.map((qui, rang) => [nom as Nom, qui, droits[rang] as string] as const),
  )

describe('contenus', () => {
  test('aucun contenu n’est oublié dans la table', () => {
    const tous = Object.keys(payload.collections).filter((nom) => !nom.startsWith('payload-'))
    expect(Object.keys(CONTENUS).sort()).toEqual(tous.sort())
  })

  test.each(lignes(CONTENUS))('%s · %s : %s', async (contenu, qui, attendu) => {
    const droits = droitsDe(qui)
    const enLigne = await creer(contenu, 'published')
    const brouillon = aDesBrouillons(contenu) ? await creer(contenu, 'draft') : enLigne

    const voit = (id: number) =>
      permis(payload.findByID({ collection: contenu, id, ...droits, depth: 0 }))
    const lecture = (await voit(brouillon)) ? 'L' : (await voit(enLigne)) ? 'P' : ''

    const creation = (await permis(creer(contenu, 'published', droits))) ? 'C' : ''
    const modification = (await permis(
      payload.update({ collection: contenu, id: enLigne, data: {}, ...droits }),
    ))
      ? 'M'
      : ''
    const suppression = (await permis(
      payload.delete({ collection: contenu, id: enLigne, ...droits }),
    ))
      ? 'S'
      : ''

    expect(lecture + creation + modification + suppression || '-').toBe(attendu)
  })
})

describe('réglages', () => {
  const exemples: Record<Reglage, object> = {
    'infos-club': {
      rue: '1 rue du Test',
      codePostal: '97427',
      ville: 'Ville',
      telephone: '0262123456',
      horaires: [{ jours: ['lundi'], ouverture: '4h', fermeture: '24h' }],
    },
    'bandeau-promo': { actif: true, texte: 'Promo' },
    accueil: { titre: 'Titre' },
    'la-salle': { presentation: 'Texte' },
    seo: { titre: 'Titre', description: 'Texte' },
    'pages-legales': { raisonSociale: 'Société' },
    'creneaux-essai': { intervalle: 30, duree: 90, places: 1, delaiMinimum: 4, joursMax: 30 },
  }

  const aDesBrouillonsDe = (reglage: Reglage) =>
    Boolean(payload.globals.config.find(({ slug }) => slug === reglage)?.versions?.drafts)

  test('aucun réglage n’est oublié dans la table', () => {
    const tous = payload.globals.config.map(({ slug }) => slug)
    expect(Object.keys(REGLAGES).sort()).toEqual(tous.sort())
  })

  test.each(lignes(REGLAGES))('%s · %s : %s', async (slug, qui, attendu) => {
    const droits = droitsDe(qui)
    const modifier = (statut: 'published' | 'draft', avec: object = {}) =>
      payload.updateGlobal({
        slug,
        data: { ...exemples[slug], ...(aDesBrouillonsDe(slug) && { _status: statut }) } as never,
        ...avec,
      })
    const voit = async () => {
      let lu: object = {}
      const autorise = await permis(
        payload.findGlobal({ slug, ...droits }).then((reglage) => (lu = reglage)),
      )
      return autorise && Object.keys(exemples[slug]).some((champ) => champ in lu)
    }

    await modifier('draft')
    const brouillonVisible = await voit()
    await modifier('published')
    const lecture = brouillonVisible ? 'L' : (await voit()) ? 'P' : ''
    const modification = (await permis(modifier('published', droits))) ? 'M' : ''

    expect(lecture + modification || '-').toBe(attendu)
  })
})

describe('un visiteur qui réclame les brouillons', () => {
  const visiteur = droitsDe('visiteur')

  test('ne reçoit pas le prix en préparation d’une formule en ligne', async () => {
    const id = await creer('formules', 'published')
    await payload.update({ collection: 'formules', id, data: { prix: 99 }, draft: true })

    const { docs } = await payload.find({ collection: 'formules', draft: true, ...visiteur })
    expect(docs.map(({ prix }) => prix)).not.toContain(99)
  })

  test('ne reçoit pas la promo en préparation', async () => {
    const data = { actif: true, texte: 'En ligne', _status: 'published' as const }
    await payload.updateGlobal({ slug: 'bandeau-promo', data })
    await payload.updateGlobal({ slug: 'bandeau-promo', data: { texte: 'Secret' }, draft: true })

    const lu = await payload.findGlobal({ slug: 'bandeau-promo', draft: true, ...visiteur })
    expect(lu.texte).not.toBe('Secret')
  })

  test('n’a pas accès à l’historique', async () => {
    expect(await permis(payload.findVersions({ collection: 'formules', ...visiteur }))).toBe(false)
    expect(await permis(payload.findGlobalVersions({ slug: 'bandeau-promo', ...visiteur }))).toBe(
      false,
    )
  })
})
