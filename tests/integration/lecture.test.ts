import type { Payload } from 'payload'
import { beforeAll, describe, expect, test } from 'vitest'
import { ouvrirLecture } from '@/site/lecture'
import { creerEquipe, demarrerPayload, photo, seConnecter } from './aides'

let payload: Payload
let session: string

beforeAll(async () => {
  payload = await demarrerPayload()
})

const visiteur = () => ouvrirLecture(payload, new Headers())
const apercuSansCompte = () => ouvrirLecture(payload, new Headers({ 'x-apercu': '1' }))
const equipeSurLeSite = () => ouvrirLecture(payload, new Headers({ Cookie: session }))
const equipeEnApercu = () =>
  ouvrirLecture(payload, new Headers({ Cookie: session, 'x-apercu': '1' }))

test('base vide : tout se lit, rien ne manque au point de planter', async () => {
  const site = await visiteur()
  expect(await site.formules()).toEqual([])
  expect(await site.avis()).toEqual([])
  expect(await site.coachs()).toEqual([])
  expect(await site.questions('accueil')).toEqual([])
  expect(await site.fermetures()).toEqual([])
  expect(await site.cours()).toEqual([])
  expect(await site.articles()).toEqual([])
  expect(await site.article('rien')).toBeUndefined()
  expect(await site.pagesDuMenu()).not.toContainEqual(
    expect.objectContaining({ href: '/planning' }),
  )
  expect((await site.legal()).siret).toBeUndefined()
  expect((await site.accueil()).titre).toBeUndefined()
  expect((await site.club()).telephone).toBeUndefined()
  expect((await site.salle()).presentation).toBeUndefined()
  expect((await site.promo()).texte).toBeUndefined()
  expect((await site.seo()).titre).toBeUndefined()
})

describe('une fois le site rempli', () => {
  beforeAll(async () => {
    await creerEquipe(payload)
    session = await seConnecter('accueil')

    const annuel = await payload.create({
      collection: 'formules',
      data: {
        nom: 'Annuel',
        prix: 39.9,
        unite: 'mois',
        engagement: 'annuel',
        _status: 'published',
      },
    })
    await payload.update({
      collection: 'formules',
      id: annuel.id,
      data: { prix: 37.9 },
      draft: true,
    })
    await payload.create({
      collection: 'formules',
      data: { nom: 'Étudiant', prix: 29.9, unite: 'mois', engagement: 'sans' },
      draft: true,
    })
    await payload.create({
      collection: 'formules',
      data: { nom: 'Pas encore de prix' } as never,
      draft: true,
    })

    await payload.updateGlobal({
      slug: 'accueil',
      data: { titre: 'Titre en ligne', _status: 'published' },
    })
    await payload.updateGlobal({
      slug: 'accueil',
      data: { titre: 'Titre en préparation' },
      draft: true,
    })
  })

  const prix = async (site: Awaited<ReturnType<typeof visiteur>>) =>
    (await site.formules()).map(({ nom, prix }) => [nom, prix])

  test('un visiteur lit ce qui est publié', async () => {
    const site = await visiteur()
    expect(site.apercu).toBeUndefined()
    expect(await prix(site)).toEqual([['Annuel', 39.9]])
    expect((await site.accueil()).titre).toBe('Titre en ligne')
  })

  test('l’équipe connectée, en aperçu, lit ce qui est en préparation', async () => {
    const site = await equipeEnApercu()
    expect(site.apercu).toBe('brouillons')
    // La formule sans prix attend d'être complète.
    expect(await prix(site)).toEqual([
      ['Annuel', 37.9],
      ['Étudiant', 29.9],
    ])
    expect((await site.accueil()).titre).toBe('Titre en préparation')
  })

  test('sans l’aperçu, l’équipe voit le site comme tout le monde', async () => {
    const site = await equipeSurLeSite()
    expect(site.apercu).toBeUndefined()
    expect(await prix(site)).toEqual([['Annuel', 39.9]])
  })

  test('l’aperçu demandé sans compte ne montre aucun brouillon', async () => {
    const site = await apercuSansCompte()
    expect(site.apercu).toBe('deconnecte')
    expect(await prix(site)).toEqual([['Annuel', 39.9]])
    expect((await site.accueil()).titre).toBe('Titre en ligne')
  })

  test('une session inventée ne montre aucun brouillon', async () => {
    const site = await ouvrirLecture(
      payload,
      new Headers({ Cookie: 'payload-token=eyJhbGciOiJub25lIn0.e30.', 'x-apercu': '1' }),
    )
    expect(site.apercu).toBe('deconnecte')
    expect(await prix(site)).toEqual([['Annuel', 39.9]])
  })

  test('les questions de la page demandée, toutes, dans l’ordre du club', async () => {
    for (let n = 1; n <= 12; n++) {
      await payload.create({
        collection: 'faq',
        data: {
          question: `Question ${n} ?`,
          reponse: 'Oui.',
          pages: n === 12 ? ['formules'] : ['accueil', 'essai'],
          _status: 'published',
        },
      })
    }
    const site = await visiteur()
    const accueil = (await site.questions('accueil')).map(({ question }) => question)
    expect(accueil).toEqual(Array.from({ length: 11 }, (_, n) => `Question ${n + 1} ?`))
    expect((await site.questions('formules')).map(({ question }) => question)).toEqual([
      'Question 12 ?',
    ])
  })

  test('les avis, dans l’ordre du club ; sur l’accueil, seulement ceux qu’il a choisis', async () => {
    const avis = (prenom: string, misEnAvant: boolean) =>
      payload.create({
        collection: 'avis',
        data: {
          prenom,
          note: 5,
          texte: 'Au top.',
          source: 'google',
          misEnAvant,
          accord: true,
          _status: 'published',
        },
      })
    await avis('Anaïs', false)
    await avis('Bruno', true)
    await avis('Chloé', true)
    const site = await visiteur()
    expect((await site.avis()).map(({ prenom }) => prenom)).toEqual(['Anaïs', 'Bruno', 'Chloé'])
    expect((await site.avis({ accueil: true })).map(({ prenom }) => prenom)).toEqual([
      'Bruno',
      'Chloé',
    ])
  })

  test('les coachs, avec leur photo', async () => {
    const portrait = await payload.create({
      collection: 'medias',
      data: { alt: 'Un coach', cadrage: 'haut' },
      file: photo('portrait-telephone.jpg'),
    })
    await payload.create({
      collection: 'coachs',
      data: { nom: 'Alex', photo: portrait.id, _status: 'published' },
    })
    const [coach] = await (await visiteur()).coachs()
    expect(coach?.photo).toMatchObject({ alt: 'Un coach', cadrage: 'haut' })
  })

  test('les fermetures en cours et à venir, pas celles qui sont passées', async () => {
    const jour = (decalage: number) => {
      const date = new Date(Date.now() + decalage * 86_400_000).toISOString().slice(0, 10)
      return `${date}T12:00:00.000Z`
    }
    const fermer = (motif: string, debut: number, fin?: number) =>
      payload.create({
        collection: 'fermetures',
        data: { motif, debut: jour(debut), ...(fin === undefined ? {} : { fin: jour(fin) }) },
      })
    await fermer('Passée', -10)
    await fermer('Longue passée', -20, -5)
    await fermer('En cours', -3, 3)
    await fermer('À venir', 8)
    const motifs = (await (await visiteur()).fermetures()).map(({ motif }) => motif)
    expect(motifs).toEqual(['En cours', 'À venir'])
  })
})

describe('planning et conseils', () => {
  const contenu = {
    root: {
      type: 'root',
      version: 1,
      direction: null,
      format: '' as const,
      indent: 0,
      children: [
        {
          type: 'paragraph',
          version: 1,
          children: [{ type: 'text', text: 'Bonjour', version: 1 }],
        },
      ],
    },
  }
  let categorie: number

  beforeAll(async () => {
    const type = (await payload.create({ collection: 'types-cours', data: { nom: 'Cardio' } })).id
    const cours = { type, fin: '20h', niveau: 'tous', _status: 'published' } as const
    await payload.create({
      collection: 'cours',
      data: { ...cours, nom: 'Boxe', jour: 'mardi', debut: '18h' },
    })
    await payload.create({
      collection: 'cours',
      data: { ...cours, nom: 'Cycling', jour: 'lundi', debut: '19h' },
    })
    await payload.create({
      collection: 'cours',
      data: { ...cours, nom: 'Secret', jour: 'lundi', debut: '7h', _status: 'draft' },
    })
    await payload.create({ collection: 'cours', data: { nom: 'À moitié' }, draft: true } as never)

    categorie = (await payload.create({ collection: 'categories', data: { nom: 'Nutrition' } })).id
    const article = { extrait: 'Résumé', contenu, _status: 'published' } as const
    await payload.create({
      collection: 'articles',
      data: { ...article, titre: 'Ancien', date: '2026-01-01T12:00:00.000Z', categorie },
    })
    await payload.create({
      collection: 'articles',
      data: { ...article, titre: 'Récent', date: '2026-06-01T12:00:00.000Z' },
    })
    await payload.create({
      collection: 'articles',
      data: { ...article, titre: 'Brouillon', date: '2026-07-01T12:00:00.000Z', _status: 'draft' },
    })
  })

  test('les cours en ligne, du lundi au dimanche', async () => {
    const cours = await (await visiteur()).cours()
    expect(cours.map(({ nom }) => nom)).toEqual(['Cycling', 'Boxe'])
    expect(cours[0]!.type).toMatchObject({ nom: 'Cardio' })
  })

  test('en aperçu, l’équipe voit aussi le cours en préparation, mais pas celui à moitié rempli', async () => {
    const cours = await (await equipeEnApercu()).cours()
    expect(cours.map(({ nom }) => nom)).toEqual(['Secret', 'Cycling', 'Boxe'])
  })

  test('les articles en ligne, du plus récent au plus ancien, sans leur texte', async () => {
    const articles = await (await visiteur()).articles()
    expect(articles.map(({ titre }) => titre)).toEqual(['Récent', 'Ancien'])
    expect(articles[0]).not.toHaveProperty('contenu')
  })

  test('un article se lit à son adresse ; un brouillon, seulement en aperçu', async () => {
    expect((await (await visiteur()).article('ancien'))?.categorie).toMatchObject({
      slug: 'nutrition',
    })
    expect(await (await visiteur()).article('brouillon')).toBeUndefined()
    expect((await (await equipeEnApercu()).article('brouillon'))?.titre).toBe('Brouillon')
  })

  test('le menu montre le planning et les conseils dès qu’il y a de quoi lire', async () => {
    const hrefs = (await (await visiteur()).pagesDuMenu()).map(({ href }) => href)
    expect(hrefs).toEqual(['/formules', '/la-salle', '/planning', '/conseils', '/contact'])
  })
})
