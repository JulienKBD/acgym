import type { Payload } from 'payload'
import { beforeAll, expect, test } from 'vitest'
import { compter, semaines, traiterMesure } from '@/mesures/mesures'
import { demarrerPayload } from './aides'

let payload: Payload
beforeAll(async () => {
  payload = await demarrerPayload()
})

const lignes = async () =>
  (await payload.find({ collection: 'mesures', pagination: false, sort: 'id' })).docs.map(
    ({ jour, evenement, emplacement, nombre }) => [jour, evenement, emplacement, nombre],
  )
const envoyer = async (corps: string) =>
  (
    await traiterMesure(
      payload,
      new Request('https://acgym.re/actions/mesurer', { method: 'POST', body: corps }),
      new Date('2026-12-14T21:00:00Z'), // Déjà le 15 à La Réunion.
    )
  ).status

test('les clics s’additionnent par jour, même arrivés en même temps', async () => {
  const clic = JSON.stringify({ evenement: 'cta_click', emplacement: 'haut-de-page' })
  expect(await Promise.all(Array.from({ length: 10 }, () => envoyer(clic)))).toEqual(
    Array(10).fill(204),
  )
  await envoyer(JSON.stringify({ evenement: 'tel_click' }))
  expect(await lignes()).toEqual([
    ['2026-12-15', 'cta_click', 'haut-de-page', 10],
    ['2026-12-15', 'tel_click', '', 1],
  ])
})

test.each([
  '',
  '{',
  'null',
  '{"evenement":"autre"}',
  '{"evenement":"cta_click","emplacement":"<script>"}',
  // Compté par le serveur quand la réservation aboutit, jamais sur parole.
  '{"evenement":"trial_form_submit"}',
])('refusé : %s', async (corps) => {
  const avant = await lignes()
  expect(await envoyer(corps)).toBe(400)
  expect(await lignes()).toEqual(avant)
})

test('le tableau de bord additionne par semaine, du lundi au dimanche, semaines vides comprises', async () => {
  await payload.delete({ collection: 'mesures', where: { id: { exists: true } } })
  const le = (jour: string) => new Date(`${jour}T08:00:00Z`)
  await compter(payload, 'cta_click', 'zones', le('2026-12-07')) // lundi
  await compter(payload, 'cta_click', 'avis', le('2026-12-13')) // dimanche
  await compter(payload, 'trial_form_submit', '', le('2026-12-14'))
  expect(await semaines(payload, le('2026-12-16'), 3)).toEqual([
    { lundi: '2026-12-14', totaux: { trial_form_submit: 1 } },
    { lundi: '2026-12-07', totaux: { cta_click: 2 } },
    { lundi: '2026-11-30', totaux: {} },
  ])
})
