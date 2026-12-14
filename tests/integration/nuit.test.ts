import type { Payload } from 'payload'
import { beforeAll, beforeEach, describe, expect, onTestFinished, test, vi } from 'vitest'
import { getPlatformProxy } from 'wrangler'
import { amorcer } from '../../scripts/donnees/amorcer'
import { travaillerLaNuit } from '@/taches/nuit'
import { effacerLesAnciennesDemandes, effacerLesAnciensMessages } from '@/taches/purge'
import { exporter } from '@/taches/sauvegarde'
import { creerEquipe, demarrerPayload } from './aides'
import { liaisonsDeTest } from './payload.config'

let payload: Payload
const { D1, R2 } = liaisonsDeTest
// Dimanche 13 décembre, minuit passé d'une seconde à La Réunion : lundi 14.
const LUNDI = new Date('2026-12-13T20:00:01Z')
const MARDI = new Date('2026-12-14T20:00:01Z')

beforeAll(async () => {
  payload = await demarrerPayload()
  await amorcer(payload)
  await creerEquipe(payload)
})

describe('données personnelles', () => {
  beforeEach(async () => {
    await payload.delete({ collection: 'demandes-essai', where: { id: { exists: true } } })
  })
  const demande = async (prenom: string, creneau: string, dernierContact: string) => {
    const { id } = await payload.create({
      collection: 'demandes-essai',
      data: { prenom, telephone: '0692123456', creneau, statut: 'venu' },
    })
    await D1.prepare('UPDATE demandes_essai SET updated_at = ? WHERE id = ?')
      .bind(dernierContact, id)
      .run()
  }

  test('effacées trois ans après le dernier contact, pas avant', async () => {
    await demande('Ancienne', '2023-12-01T05:00:00.000Z', '2023-12-02T05:00:00.000Z')
    await demande('Recontactée', '2023-12-01T05:00:00.000Z', '2024-06-01T05:00:00.000Z')
    await demande('Récente', '2023-12-20T05:00:00.000Z', '2023-12-02T05:00:00.000Z')
    expect(await effacerLesAnciennesDemandes(payload, LUNDI)).toBe(1)
    const { docs } = await payload.find({ collection: 'demandes-essai', sort: 'prenom' })
    expect(docs.map(({ prenom }) => prenom)).toEqual(['Recontactée', 'Récente'])
  })
})

test('un message est effacé un an après sa dernière modification, pas avant', async () => {
  for (const [prenom, date] of [
    ['Ancien', '2025-12-13T19:00:00.000Z'],
    ['Récent', '2025-12-14T05:00:00.000Z'],
  ] as const) {
    const { id } = await payload.create({
      collection: 'messages',
      data: { prenom, reponse: '0692 12 34 56', message: 'Bonjour' },
    })
    await D1.prepare('UPDATE messages SET updated_at = ? WHERE id = ?').bind(date, id).run()
  }
  expect(await effacerLesAnciensMessages(payload, LUNDI)).toBe(1)
  const { docs } = await payload.find({ collection: 'messages' })
  expect(docs.map(({ prenom }) => prenom)).toEqual(['Récent'])
})

describe('sauvegarde', () => {
  test('rejouée sur une base vide, elle redonne exactement les mêmes données', async () => {
    await payload.create({
      collection: 'avis',
      data: {
        prenom: 'L’« été » ; --',
        note: 5,
        texte: "C'est top;\nvraiment ''top'' ?1 🇷🇪",
        source: 'google',
        accord: true,
        _status: 'published',
      },
    })
    const ailleurs = await getPlatformProxy<Cloudflare.Env>({
      persist: false,
      remoteBindings: false,
      envFiles: [],
    })
    onTestFinished(() => ailleurs.dispose())
    const copie = ailleurs.env.D1
    const instructions = await exporter(D1)
    await copie.batch(instructions.map((une) => copie.prepare(une)))

    expect(await exporter(copie)).toEqual(instructions)
    expect((await copie.prepare('SELECT texte FROM avis').all()).results).toEqual([
      { texte: "C'est top;\nvraiment ''top'' ?1 🇷🇪" },
    ])
    expect((await copie.prepare('PRAGMA foreign_key_check').all()).results).toEqual([])
  })
})

describe('chaque nuit', () => {
  const noms = async () => (await R2.list({ prefix: 'acgym-' })).objects.map(({ key }) => key)

  test('le lundi, une sauvegarde est rangée, et celles de plus de douze semaines partent', async () => {
    for (const nom of ['acgym-2026-09-14.sql', 'acgym-2026-09-21.sql']) await R2.put(nom, 'x')
    await R2.put('photo.jpg', 'x')
    expect(await travaillerLaNuit(payload, { D1, SAUVEGARDES: R2 }, LUNDI)).toEqual([])
    expect(await noms()).toEqual(['acgym-2026-09-21.sql', 'acgym-2026-12-14.sql'])
    expect(await (await R2.get('acgym-2026-12-14.sql'))!.text()).toContain('INSERT INTO "formules"')
    expect(await R2.head('photo.jpg')).not.toBeNull()
  })

  test('les autres jours, pas de sauvegarde', async () => {
    await travaillerLaNuit(payload, { D1, SAUVEGARDES: R2 }, MARDI)
    expect(await noms()).not.toContain('acgym-2026-12-15.sql')
  })

  test('une tâche en échec n’empêche pas les autres, et se voit', async () => {
    const journal = vi.spyOn(console, 'error').mockImplementation(() => {})
    const enPanne = { put: () => Promise.reject(new Error('plein')) } as unknown as R2Bucket
    const effacer = vi.spyOn(payload, 'delete')
    expect(await travaillerLaNuit(payload, { D1, SAUVEGARDES: enPanne }, LUNDI)).toEqual([
      'Sauvegarde',
    ])
    expect(effacer).toHaveBeenCalled()
    expect(journal.mock.calls.flat().join()).toContain('plein')
    journal.mockRestore()
  })
})
