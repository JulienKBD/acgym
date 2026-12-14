import { expect, test } from 'vitest'
import { evenement, lireNomDeFichier, nomDeFichier } from '@/essai/agenda'

test('l’adresse du fichier contient le créneau, et rien d’autre n’est accepté', () => {
  expect(nomDeFichier('2026-12-15T09:30')).toBe('2026-12-15-0930.ics')
  expect(lireNomDeFichier('2026-12-15-0930.ics')?.toISOString()).toBe('2026-12-15T05:30:00.000Z')
  for (const faux of [
    '2026-13-45-9999.ics',
    '2026-12-15-0930',
    'x.ics',
    '2026-12-15-0930.ics%0A',
  ]) {
    expect(lireNomDeFichier(faux)).toBeNull()
  }
})

test('un rendez-vous que tous les agendas comprennent', () => {
  const fichier = evenement({
    debut: new Date('2026-12-15T05:30:00.000Z'),
    duree: 90,
    adresse: '8 rue Georgette Vassor, 97427 L’Étang-Salé',
    aApporter: ['Une serviette', 'Des chaussures de sport'],
    cree: new Date('2026-12-14T04:00:00.000Z'),
  })
  const lignes = fichier.split('\r\n')
  expect(lignes.slice(0, 2)).toEqual(['BEGIN:VCALENDAR', 'VERSION:2.0'])
  expect(lignes).toContain('DTSTART:20261215T053000Z')
  expect(lignes).toContain('DTEND:20261215T070000Z')
  expect(lignes).toContain('DTSTAMP:20261214T040000Z')
  // La virgule sépare des valeurs dans ce format : elle est échappée.
  expect(lignes).toContain('LOCATION:8 rue Georgette Vassor\\, 97427 L’Étang-Salé')
  expect(fichier.endsWith('END:VCALENDAR\r\n')).toBe(true)
  for (const ligne of lignes) expect(new TextEncoder().encode(ligne).length).toBeLessThanOrEqual(75)
})
