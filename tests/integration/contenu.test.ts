import type { Payload } from 'payload'
import { beforeAll, describe, expect, test, vi } from 'vitest'
import type { Cours, TypeCours } from '@/payload-types'
import { demarrerPayload, erreursDe } from './aides'
import { liaisonsDeTest } from './payload.config'

let payload: Payload

beforeAll(async () => {
  payload = await demarrerPayload()
})

const publiee = { _status: 'published' as const }

describe('formules', () => {
  const formule = {
    nom: 'Abonnement',
    prix: 39.9,
    unite: 'mois' as const,
    engagement: 'annuel' as const,
    ...publiee,
  }
  const creer = (valeurs: object) =>
    erreursDe(payload.create({ collection: 'formules', data: { ...formule, ...valeurs } }))

  test('un prix normal est accepté, avec ou sans parrainage', async () => {
    expect(await creer({})).toEqual({})
    expect(await creer({ prixParrainage: 34.9 })).toEqual({})
  })

  test.each([
    [{ prix: -1 }, 'prix', /ne peut pas être négatif/],
    [{ prix: 39.999 }, 'prix', /Deux chiffres après la virgule au maximum/],
    [{ prix: null }, 'prix', /obligatoire|requis/i],
    [{ prixParrainage: 45 }, 'prixParrainage', /plus bas que le prix normal/],
    [{ prixParrainage: 39.9 }, 'prixParrainage', /plus bas que le prix normal/],
    [{ nom: '' }, 'nom', /obligatoire|requis/i],
  ])('%o est refusé', async (valeurs, champ, message) => {
    expect((await creer(valeurs))[champ]).toMatch(message)
  })
})

describe('avis', () => {
  const avis = {
    prenom: 'Prénom',
    note: 5,
    texte: 'Texte de test',
    source: 'sur-place' as const,
    ...publiee,
  }
  const creer = (valeurs: object) =>
    erreursDe(payload.create({ collection: 'avis', data: { ...avis, ...valeurs } as never }))

  test('sans l’accord de la personne, il ne peut pas être publié', async () => {
    expect((await creer({})).accord).toMatch(/accord de la personne/)
    expect((await creer({ accord: false })).accord).toMatch(/accord de la personne/)
    expect(await creer({ accord: true })).toEqual({})
  })

  test('la note va de 1 à 5, sans demi-point', async () => {
    expect(await creer({ accord: true, note: 6 })).toHaveProperty('note')
    expect(await creer({ accord: true, note: 0 })).toHaveProperty('note')
    expect(await creer({ accord: true, note: 4.5 })).toHaveProperty('note')
  })
})

describe('planning', () => {
  let type: TypeCours

  beforeAll(async () => {
    type = await payload.create({ collection: 'types-cours', data: { nom: 'Cross-training' } })
  })

  const cours = (valeurs: object) => ({
    nom: 'Cours de test',
    type: type.id,
    jour: 'lundi' as const,
    debut: '18:00',
    fin: '19:00',
    niveau: 'tous' as const,
    ...publiee,
    ...valeurs,
  })
  const creer = (valeurs: object) =>
    payload.create({ collection: 'cours', data: cours(valeurs) }) as Promise<Cours>

  test('une heure écrite « 18h30 » est rangée « 18:30 »', async () => {
    const { debut, fin } = await creer({ debut: '18h30', fin: '19h' })
    expect([debut, fin]).toEqual(['18:30', '19:00'])
  })

  test('un cours peut finir à minuit', async () => {
    expect(await erreursDe(creer({ debut: '23:00', fin: '00:00' }))).toEqual({})
  })

  test.each([
    [{ debut: '19:00', fin: '18:00' }, 'fin', /après le début/],
    [{ debut: '18:00', fin: '18:00' }, 'fin', /après le début/],
    [{ debut: 'ce soir' }, 'debut', /comme 18h30/],
    [{ debut: '' }, 'debut', /comme 18h30/],
  ])('%o est refusé', async (valeurs, champ, message) => {
    expect((await erreursDe(creer(valeurs)))[champ]).toMatch(message)
  })

  test('la liste suit la semaine : lundi matin d’abord, dimanche soir en dernier', async () => {
    await payload.delete({ collection: 'cours', where: { id: { exists: true } } })
    await creer({ nom: 'dimanche soir', jour: 'dimanche', debut: '20:00', fin: '21:00' })
    await creer({ nom: 'lundi soir', debut: '18:00' })
    await creer({ nom: 'mercredi', jour: 'mercredi' })
    await creer({ nom: 'lundi matin', debut: '9h', fin: '10h' })

    const { docs } = await payload.find({ collection: 'cours', sort: 'rang' })
    expect(docs.map(({ nom }) => nom)).toEqual([
      'lundi matin',
      'lundi soir',
      'mercredi',
      'dimanche soir',
    ])
    expect(payload.collections.cours.config.defaultSort).toBe('rang')
  })

  test('une fermeture dure un ou plusieurs jours, jamais à l’envers', async () => {
    const fermer = (debut: string, fin?: string) =>
      erreursDe(
        payload.create({
          collection: 'fermetures',
          data: {
            motif: 'Travaux',
            debut: `${debut}T12:00:00.000Z`,
            fin: fin && `${fin}T12:00:00.000Z`,
          },
        }),
      )
    expect(await fermer('2026-12-25')).toEqual({})
    expect(await fermer('2026-12-25', '2026-12-25')).toEqual({})
    expect(await fermer('2026-12-25', '2026-12-31')).toEqual({})
    expect((await fermer('2026-12-25', '2026-12-24')).fin).toMatch(/avant le premier/)
  })
})

describe('articles', () => {
  const creer = (valeurs: object) =>
    payload.create({
      collection: 'articles',
      data: { titre: "S'entraîner à 4h", extrait: 'Résumé', ...valeurs } as never,
      draft: true,
    })

  test('l’adresse vient du titre, et ne bouge plus quand le titre change', async () => {
    const article = await creer({})
    expect(article.slug).toBe('s-entrainer-a-4h')

    const renomme = await payload.update({
      collection: 'articles',
      id: article.id,
      data: { titre: 'Un nouveau titre' },
      draft: true,
    })
    expect(renomme.slug).toBe('s-entrainer-a-4h')
  })

  test('écrit à une heure du matin, il porte la date du jour au club, pas celle de la veille', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-13T21:00:00Z') })
    const { date } = await creer({ titre: 'Nuit' }).finally(() => vi.useRealTimers())
    expect(date).toBe('2026-12-14T12:00:00.000Z')
  })

  test('une adresse tapée à la main est remise au propre', async () => {
    expect((await creer({ slug: 'Mon Adresse !' })).slug).toBe('mon-adresse')
  })
})

describe('demandes d’essai', () => {
  const demande = {
    prenom: 'Prénom',
    telephone: '0692 12 34 56',
    creneau: '2026-12-15T14:30:00.000Z',
  }
  const creer = (valeurs: object) =>
    payload.create({ collection: 'demandes-essai', data: { ...demande, ...valeurs } as never })

  test('le téléphone est toujours rangé de la même façon, celle qu’on lit', async () => {
    for (const telephone of ['0692123456', '+262 692 12 34 56', '0692.12.34.56']) {
      expect(await creer({ telephone })).toMatchObject({ telephone: '0692 12 34 56' })
    }
    expect(await creer({ telephone: '+33612345678' })).toMatchObject({
      telephone: '06 12 34 56 78',
    })
  })

  test('une nouvelle demande est « réservée »', async () => {
    expect(await creer({})).toMatchObject({ statut: 'reserve' })
  })

  test('un numéro impossible est refusé', async () => {
    expect((await erreursDe(creer({ telephone: '123' }))).telephone).toMatch(/0692 12 34 56/)
  })
})

describe('réglages', () => {
  test('la promo ne peut pas finir avant d’avoir commencé', async () => {
    const regler = (debut: string, fin: string) =>
      erreursDe(
        payload.updateGlobal({
          slug: 'bandeau-promo',
          data: {
            actif: true,
            texte: 'Promo de test',
            debut: `${debut}T12:00:00.000Z`,
            fin: `${fin}T12:00:00.000Z`,
            ...publiee,
          },
        }),
      )
    expect((await regler('2026-12-20', '2026-12-10')).fin).toMatch(/avant le premier/)
    expect(await regler('2026-12-10', '2026-12-20')).toEqual({})
  })

  test('le téléphone et les horaires du club sont compris et mis au propre', async () => {
    const infos = await payload.updateGlobal({
      slug: 'infos-club',
      data: {
        rue: '8 rue Georgette Vassor',
        codePostal: '97427',
        ville: "L'Étang-Salé",
        telephone: '02 62 10 03 89',
        horaires: [{ jours: ['lundi'], ouverture: '4h', fermeture: '24h' }],
        ...publiee,
      },
    })
    expect(infos.telephone).toBe('0262 10 03 89')
    expect(infos.horaires?.[0]).toMatchObject({ ouverture: '04:00', fermeture: '00:00' })
  })

  test('la note Google reste entre 1 et 5', async () => {
    const regler = (noteGoogle: number) =>
      erreursDe(payload.updateGlobal({ slug: 'infos-club', data: { noteGoogle, ...publiee } }))
    expect(await regler(5.1)).toHaveProperty('noteGoogle')
    expect(await regler(4.7)).toEqual({})
  })
})

test('aucune table n’approche les 100 colonnes permises par D1', async () => {
  const { results } = await liaisonsDeTest.D1.prepare(
    `SELECT tables.name, count(*) AS colonnes
     FROM sqlite_master AS tables JOIN pragma_table_info(tables.name) GROUP BY tables.name`,
  ).all<{ name: string; colonnes: number }>()

  expect(results.length).toBeGreaterThan(20)
  expect(results.filter(({ colonnes }) => colonnes > 80)).toEqual([])
})
